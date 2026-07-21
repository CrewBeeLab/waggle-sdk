import assert from "node:assert/strict";
import test from "node:test";

import { createTimelineState, reduceTimelineEvent, AssistantTextStreamBuffer, buildToolSegmentView, createRunLoopStripState, reduceRunLoopStripEvent, createRunTimelineController, fallbackToolTarget } from "../../dist/view/index.js";
import { expectInterleavedOrder, expectNoDuplicateSegments, expectStreamingFlushBudget, expectTimelineSegments, runTimelineFixture } from "../../dist/testing/index.js";

test("TimelineReducer builds interleaved assistant/tool timeline from RunEvent", () => {
  const events = [
    event(1, "message.part.started", { messageId: "msg_1", messagePartId: "part_1" }, { messagePartId: "part_1" }),
    event(2, "message.part.delta", { messagePartId: "part_1", delta: "Reading " }, { messagePartId: "part_1" }),
    event(3, "message.part.completed", { messagePartId: "part_1", finalText: "Reading files." }, { messagePartId: "part_1" }),
    event(4, "tool.call.started", { toolCallId: "tool_1", toolName: "workspace.read", publicView: toolView("tool_1", "running") }, { toolCallId: "tool_1" }),
    event(5, "tool.call.completed", { toolCallId: "tool_1", publicView: toolView("tool_1", "succeeded") }, { toolCallId: "tool_1" }),
    event(6, "message.part.delta", { messagePartId: "part_2", delta: "Done." }, { messagePartId: "part_2" }),
  ];
  const state = events.reduce(reduceTimelineEvent, createTimelineState("run_1", "session_1"));

  assert.deepEqual(state.orderedSegmentIds, ["part_1", "tool:tool_1", "part_2"]);
  assert.equal(state.segmentsById.part_1.kind, "assistant_text");
  assert.equal(state.segmentsById.part_1.text, "Reading files.");
  assert.equal(state.segmentsById["tool:tool_1"].kind, "tool_call");
  assert.equal(state.segmentsById["tool:tool_1"].publicView.title, "Read file · src/index.ts");
});

test("TimelineReducer retains the richest safe shell preview through terminal events", () => {
  const started = {
    ...toolView("tool_shell", "running"),
    toolName: "shell.exec",
    displayName: "Run command",
    title: "Run command",
    summary: "Run command",
    inputPreview: { kind: "terminal", content: "echo SAFE_MARKER", path: ".", truncated: false }
  };
  const completed = {
    toolCallId: "tool_shell",
    toolName: "shell.exec",
    displayName: "Run command",
    title: "Run command",
    summary: "Run command",
    status: "succeeded",
    effect: "execute",
    riskLevel: "medium",
    durationMs: 12,
    inputPreview: { kind: "terminal", content: "echo SAFE_MARKER", path: ".", truncated: false },
    outputPreview: { kind: "terminal", stdoutPreview: "SAFE_MARKER\n", stderrPreview: "", exitCode: 0, truncated: false }
  };
  const state = [
    event(1, "tool.call.started", { toolCallId: "tool_shell", publicView: started }, { toolCallId: "tool_shell" }),
    event(2, "tool.call.completed", { toolCallId: "tool_shell", publicView: completed }, { toolCallId: "tool_shell" })
  ].reduce(reduceTimelineEvent, createTimelineState("run_1"));
  const view = state.segmentsById["tool:tool_shell"].publicView;
  assert.equal(view.inputPreview.content, "echo SAFE_MARKER");
  assert.equal(view.outputPreview.stdoutPreview, "SAFE_MARKER\n");
  assert.equal(view.outputPreview.exitCode, 0);
  assert.equal(view.durationMs, 12);
  assert.equal(view.inputPreview.content, "echo SAFE_MARKER");
});

test("TimelineReducer treats lifecycle previews as snapshots and only explicit output deltas as append-only", () => {
  const started = {
    ...toolView("tool_snapshot", "running"),
    toolName: "shell.exec",
    inputPreview: { kind: "terminal", label: "Command", content: "echo SNAPSHOT_MARKER", path: "workspace", byteSize: 20, truncated: true },
    outputPreview: { kind: "terminal", stdoutPreview: "A" }
  };
  const terminal = {
    ...started,
    status: "succeeded",
    inputPreview: { kind: "terminal", content: "echo SNAPSHOT_MARKER", truncated: false },
    outputPreview: { kind: "terminal", stdoutPreview: "ABC", stderrPreview: "warning\n", exitCode: 0, truncated: false }
  };
  const events = [
    event(1, "tool.call.started", { toolCallId: "tool_snapshot", publicView: started }, { toolCallId: "tool_snapshot" }),
    event(2, "tool.call.output.delta", { toolCallId: "tool_snapshot", outputPreviewDelta: { kind: "terminal", stdoutPreview: "B" } }, { toolCallId: "tool_snapshot" }),
    event(3, "tool.call.output.delta", { toolCallId: "tool_snapshot", outputPreviewDelta: { kind: "terminal", stdoutPreview: "C" } }, { toolCallId: "tool_snapshot" }),
    event(4, "tool.call.completed", { toolCallId: "tool_snapshot", publicView: terminal }, { toolCallId: "tool_snapshot" })
  ];
  const state = events.reduce(reduceTimelineEvent, createTimelineState("run_1"));
  const view = state.segmentsById["tool:tool_snapshot"].publicView;
  assert.equal(view.inputPreview.content, "echo SNAPSHOT_MARKER");
  assert.equal(view.inputPreview.path, "workspace");
  assert.equal(view.inputPreview.byteSize, 20);
  assert.equal(view.inputPreview.truncated, true);
  assert.equal(fallbackToolTarget(view.inputPreview), "workspace");
  assert.equal(view.outputPreview.stdoutPreview, "ABC");
  assert.equal(view.outputPreview.stderrPreview, "warning\n");
  assert.equal(view.outputPreview.exitCode, 0);

  const replayed = [...events, events[3]].reduce(reduceTimelineEvent, createTimelineState("run_1"));
  assert.deepEqual(replayed.segmentsById["tool:tool_snapshot"].publicView, view);
});

test("TimelineReducer appends genuine ordered output deltas exactly once", async () => {
  const deltas = ["A", "B", "C"].map((value, index) => event(index + 2, "tool.call.output.delta", { toolCallId: "tool_delta", outputPreviewDelta: { kind: "terminal", stdoutPreview: value } }, { toolCallId: "tool_delta" }));
  const started = event(1, "tool.call.started", { toolCallId: "tool_delta", publicView: { ...toolView("tool_delta", "running"), toolName: "shell.exec" } }, { toolCallId: "tool_delta" });
  const stream = [started, ...deltas, deltas[1]];
  const state = stream.reduce(reduceTimelineEvent, createTimelineState("run_1"));
  assert.equal(state.segmentsById["tool:tool_delta"].publicView.outputPreview.stdoutPreview, "ABC");

  const controller = createRunTimelineController({ client: { runs: { events: async function* () { for (const item of stream) yield item; } } }, runId: "run_1" });
  await controller.start();
  assert.equal(controller.getState().segmentsById["tool:tool_delta"].publicView.outputPreview.stdoutPreview, "ABC");
});

test("slim runtime message projection rebuilds text and thinking parts without raw payloads", async () => {
  const slim = [
    event(12, "message.delta", { messageId: "msg_slim", messagePartId: "part_thinking", kind: "thinking", delta: "Inspecting", renderHint: "plain_streaming" }, { messageId: "msg_slim", messagePartId: "part_thinking" }),
    event(18, "message.delta", { messageId: "msg_slim", messagePartId: "part_text", kind: "text", delta: "Hello ", renderHint: "markdown" }, { messageId: "msg_slim", messagePartId: "part_text" }),
    event(27, "message.delta", { messageId: "msg_slim", messagePartId: "part_text", kind: "text", delta: "world", renderHint: "markdown" }, { messageId: "msg_slim", messagePartId: "part_text" }),
    event(35, "message.completed", { messageId: "msg_slim", messagePartId: "part_text", kind: "text", finalText: "Hello world", status: "completed", renderHint: "markdown" }, { messageId: "msg_slim", messagePartId: "part_text" })
  ];
  assert.equal(JSON.stringify(slim).includes('"message"'), false);
  assert.equal(JSON.stringify(slim).includes('"partial"'), false);
  assert.equal(JSON.stringify(slim).includes('"arguments"'), false);
  const state = slim.reduce(reduceTimelineEvent, createTimelineState("run_1", "session_1"));
  assert.deepEqual(state.orderedSegmentIds, ["part_thinking", "part_text"]);
  assert.equal(state.segmentsById.part_thinking.contentKind, "thinking");
  assert.equal(state.segmentsById.part_thinking.text, "Inspecting");
  assert.equal(state.segmentsById.part_text.contentKind, "text");
  assert.equal(state.segmentsById.part_text.text, "Hello world");
  assert.equal(state.segmentsById.part_text.completed, true);

  const controller = createRunTimelineController({ client: { runs: { events: async function* () { for (const item of slim) yield item; } } }, runId: "run_1" });
  await controller.start();
  assert.equal(controller.getState().segmentsById.part_text.text, "Hello world");
  assert.equal(controller.getState().lastSequence, 35);

  const buffer = new AssistantTextStreamBuffer({ minCharsLatin: 6, maxDelayMs: 1000 });
  buffer.append("Hello ");
  assert.equal(buffer.shouldFlush(1), true);
  assert.equal(buffer.flush(1), "Hello ");
  buffer.append("world");
  assert.equal(buffer.complete("Hello world"), "Hello world");
});

test("TimelineReducer links diff and approval segments", () => {
  const events = [
    event(1, "tool.call.completed", { toolCallId: "tool_patch", publicView: { ...toolView("tool_patch", "succeeded"), diffRef: { diffId: "diff_tool_patch" } } }, { toolCallId: "tool_patch" }),
    event(2, "diff.created", { diffId: "diff_tool_patch", toolCallId: "tool_patch", changedFiles: [{ path: "src/a.ts", status: "modified" }], diffSummary: "1 file changed" }, { toolCallId: "tool_patch", diffId: "diff_tool_patch" }),
    event(3, "confirmation.required", { confirmationId: "conf_1", title: "Review diff", reason: "File modification", diffRef: { diffId: "diff_tool_patch" } }, { toolCallId: "tool_patch", confirmationId: "conf_1", diffId: "diff_tool_patch" }),
  ];
  const state = events.reduce(reduceTimelineEvent, createTimelineState("run_1"));

  assert.deepEqual(state.orderedSegmentIds, ["tool:tool_patch", "diff:diff_tool_patch", "approval:conf_1"]);
  assert.equal(state.segmentsById["diff:diff_tool_patch"].summary, "1 file changed");
  assert.equal(state.segmentsById["approval:conf_1"].toolCallId, "tool_patch");
});

test("TimelineReducer preserves stable public run failure fields", () => {
  const state = [event(9, "run.failed", {
    code: "model_provider_quota_exhausted",
    category: "quota",
    message: "The model provider quota is exhausted.",
    reason: "The model provider quota is exhausted.",
    retryable: false,
    upstreamStatus: 429,
    providerCode: "1113"
  })].reduce(reduceTimelineEvent, createTimelineState("run_1"));

  assert.deepEqual(state.segmentsById["error:9"], {
    id: "error:9",
    kind: "error",
    runId: "run_1",
    sequence: 9,
    timestamp: "2026-06-05T00:00:00.009Z",
    message: "The model provider quota is exhausted.",
    code: "model_provider_quota_exhausted",
    category: "quota",
    retryable: false,
    upstreamStatus: 429,
    providerCode: "1113"
  });
});

test("AssistantTextStreamBuffer batches short CJK deltas", () => {
  const buffer = new AssistantTextStreamBuffer({ minCharsCjk: 4, maxDelayMs: 1000 });
  buffer.append("你");
  buffer.append("好");
  assert.equal(buffer.shouldFlush(10), false);
  buffer.append("世界");
  assert.equal(buffer.shouldFlush(11), true);
  assert.equal(buffer.flush(11), "你好世界");
  assert.equal(buffer.complete("你好世界。"), "你好世界。");
});

test("buildToolSegmentView hides toolName in product mode", () => {
  const view = buildToolSegmentView({
    ...toolView("tool_1", "succeeded"),
    inputPreview: { kind: "terminal", content: "echo SAFE", path: "workspace" },
    outputPreview: { kind: "terminal", stdoutPreview: "SAFE\n" },
    developerRefs: { traceRef: "trace_1" }
  }, { productMode: true });
  assert.equal("toolName" in view, false);
  assert.equal("developerRefs" in view, false);
  assert.equal(view.inputPreview.content, "echo SAFE");
  assert.equal(view.outputPreview.stdoutPreview, "SAFE\n");
});

test("RunLoopStrip reducer summarizes current run phase", () => {
  const events = [
    event(1, "run.started", {}),
    event(2, "tool.call.started", { toolCallId: "tool_1", publicView: toolView("tool_1", "running") }, { toolCallId: "tool_1" }),
    event(3, "confirmation.required", { confirmationId: "conf_1", title: "Review diff" }, { confirmationId: "conf_1" }),
    event(4, "diff.created", { diffId: "diff_1", changedFiles: [{ path: "src/a.ts", status: "modified" }], diffSummary: "1 file changed" }, { diffId: "diff_1" }),
    event(5, "run.succeeded", {})
  ];
  const state = events.reduce(reduceRunLoopStripEvent, createRunLoopStripState());

  assert.equal(state.phase, "done");
  assert.equal(state.label, "Done");
  assert.deepEqual(state.stats, { toolsUsed: 1, filesChanged: 1, approvalsPending: 1 });
});

test("TimelineController orders streamed events before reducing and supports selection", async () => {
  const streamed = [
    event(2, "message.part.completed", { messagePartId: "part_1", finalText: "Hello." }, { messagePartId: "part_1" }),
    event(1, "message.part.delta", { messagePartId: "part_1", delta: "Hel" }, { messagePartId: "part_1" }),
    event(3, "tool.call.completed", { toolCallId: "tool_1", publicView: toolView("tool_1", "succeeded") }, { toolCallId: "tool_1" })
  ];
  const client = { runs: { events: async function* () { for (const item of streamed) yield item; } } };
  const controller = createRunTimelineController({ client, runId: "run_1" });
  let notifications = 0;
  const unsubscribe = controller.subscribe(() => { notifications += 1; });
  await controller.start();
  controller.selectSegment("tool:tool_1");
  unsubscribe();

  const state = controller.getState();
  assert.deepEqual(state.orderedSegmentIds, ["part_1", "tool:tool_1"]);
  assert.equal(state.segmentsById.part_1.text, "Hello.");
  assert.equal(state.selectedSegmentId, "tool:tool_1");
  assert.ok(notifications >= 2);
});

test("SDK testing fixtures cover P0 timeline scenarios", () => {
  const interleaved = expectTimelineSegments(runTimelineFixture("interleaved-text-tool-text-tool"));
  expectNoDuplicateSegments(interleaved.state);
  expectInterleavedOrder(interleaved.state, ["part_1", "tool:tool_read", "part_2", "tool:tool_search"]);

  const patch = expectTimelineSegments(runTimelineFixture("workspace-patch-approval-diff"));
  expectInterleavedOrder(patch.state, ["tool:tool_patch", "diff:diff_patch", "approval:conf_patch"]);

  const shell = expectTimelineSegments(runTimelineFixture("shell-command-output"));
  assert.deepEqual(shell.toMatchSnapshot(), ["tool_call:succeeded:$ npm test · exit 0"]);

  const flushes = expectStreamingFlushBudget({
    deltas: runTimelineFixture("long-cjk-stream").filter((event) => event.type === "message.part.delta").map((event) => event.payload.delta),
    options: { minCharsCjk: 8, maxDelayMs: 1000 },
    maxFlushes: 4
  });
  assert.ok(flushes.length > 0);
});

function event(sequence, type, payload, correlation = {}) {
  return { id: `evt_${sequence}`, runId: "run_1", sessionId: "session_1", sequence, type, timestamp: `2026-06-05T00:00:00.${String(sequence).padStart(3, "0")}Z`, payload, visibility: "user", correlation, schemaVersion: "waggle.run_event.v1.1" };
}

function toolView(toolCallId, status) {
  return { toolCallId, toolName: "workspace.read", displayName: "Read file", title: "Read file · src/index.ts", summary: "Read src/index.ts", target: "src/index.ts", status, effect: "read", riskLevel: "low", inputPreview: { kind: "file", path: "src/index.ts" } };
}

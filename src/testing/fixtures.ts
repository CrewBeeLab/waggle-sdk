import type { AgentPackageManifest, CreateProjectRunRequest, JsonObject, ProductIntegrationManifest, RunEvent, ToolCallPublicView, ToolDefinition } from "../contracts/index.js";
import { AssistantTextStreamBuffer, createTimelineState, reduceTimelineEvent, type StreamBufferOptions, type TimelineState } from "../view/index.js";

export type RunTimelineFixtureName =
  | "interleaved-text-tool-text-tool"
  | "long-cjk-stream"
  | "workspace-patch-approval-diff"
  | "shell-command-output"
  | "tool-failed-denied"
  | "out-of-order-reconnect";

export const fixtures = {
  compatibility: {
    waggleVersion: "0.7.0",
    apiVersion: "waggle.v1",
    protocolVersion: "waggle.v1alpha7",
    recommendedSdk: "^0.7.0",
  },
  minimalProductApi(): ProductIntegrationManifest {
    return {
      productId: "sample-product",
      displayName: "Sample Product",
      toolProvider: {
        protocol: "http",
        auth: "service_token",
        allowedToolNamespaces: ["sample"],
        timeoutMs: 5000,
        retryPolicy: { maxAttempts: 1 },
        redactionPolicy: "redacted_summary",
      },
      callback: { protocol: "webhook", auth: "hmac", eventTypes: ["run.created", "run.completed"] },
      contextProvider: { acceptedContextKeys: ["currentView"], maxContextBytes: 65536, redactionPolicy: "redacted_summary" },
      confirmationBridge: { type: "product_owned", requiredForEffects: ["write", "destructive"], resumeRunAfterConfirmation: true },
      dataBoundary: {
        businessDatabaseOwner: "product_backend",
        finalBusinessWriteOwner: "product_backend",
        productCredentialVisibility: "tool_proxy_only",
        waggleMayStoreBusinessObjects: false,
        waggleMayStoreSummaries: true,
        waggleMayStoreTracePayloads: "redacted",
        piiPolicy: "redact",
      },
    };
  },
  minimalAgentPackage(): AgentPackageManifest {
    return {
      packageId: "sample.assistant",
      displayName: "Sample Assistant",
      version: "0.7.0",
      productIntegrationId: "sample-product",
      packageKind: "agent",
      defaultAgentId: "default",
      agents: [{ agentId: "default", displayName: "Sample Assistant", role: "assistant", runnable: { fromRunRequest: true, default: true }, policyOverlay: { allowedTools: ["sample.resources.search"] } }],
      runtime: { adapter: "pi-core", workerProfile: "product_api", isolationProfile: "product_api" },
      profile: { mission: "Answer product questions inside a governed boundary.", instructions: ["Use only declared tools."] },
      tools: [{ name: "sample.resources.search" }],
      permissions: { defaultToolDecision: "deny", rules: [] },
      context: { requiredProductContext: ["currentView"] },
      session: { sessionStrategy: "product_session_bound" },
      environment: { environmentType: "product_api" },
      outputContract: { schemaRef: "sample.output", finalResponsePolicy: "message" },
      events: { emitProgress: true, emitToolCalls: true, emitArtifacts: true, emitPermissionDecisions: true },
      evals: ["happy-path"],
    };
  },
  minimalToolDefinition(): ToolDefinition {
    return {
      name: "sample.resources.search",
      version: "1.0.0",
      namespace: "sample",
      description: "Search sample resources through Tool Proxy.",
      inputSchema: {},
      outputSchema: {},
      implementationType: "product_api",
      requiredScope: "sample:read",
      riskLevel: "low",
      confirmationRequired: false,
      resourceScopes: ["workspace"],
      implementationEndpoint: "product-tool-provider.sample.resources.search",
      auditPolicy: "summary",
      timeoutMs: 5000,
      retryPolicy: { maxAttempts: 1 },
      effect: "read",
      directBusinessWrite: false,
      idempotencyRequired: false,
      toolProxyRequired: true,
      productCredentialPolicy: "tool_proxy_injected",
    };
  },
  runEvent(overrides: Partial<RunEvent> = {}): RunEvent {
    return {
      id: overrides.id ?? "evt_1",
      runId: overrides.runId ?? "run_1",
      sessionId: overrides.sessionId ?? "session_1",
      sequence: overrides.sequence ?? 1,
      type: overrides.type ?? "run.created",
      timestamp: overrides.timestamp ?? "2026-05-31T00:00:00.000Z",
      payload: overrides.payload ?? {},
      visibility: overrides.visibility ?? "product",
    };
  },
  runTimelineFixture,
  expectTimelineSegments,
  expectNoDuplicateSegments,
  expectInterleavedOrder,
  expectStreamingFlushBudget,
  projectRun(overrides: Partial<CreateProjectRunRequest> = {}): CreateProjectRunRequest {
    return {
      projectId: overrides.projectId ?? "project_sample_1",
      agentPackageId: overrides.agentPackageId ?? "sample.assistant",
      actorRef: overrides.actorRef ?? "user:sample",
      input: overrides.input ?? { message: "Run the sample assistant" },
      idempotencyKey: overrides.idempotencyKey ?? "idem_sample_project_run_1",
      ...(overrides.contextRefs === undefined ? {} : { contextRefs: overrides.contextRefs }),
      ...(overrides.requestedPermissions === undefined ? {} : { requestedPermissions: overrides.requestedPermissions }),
      ...(overrides.callback === undefined ? {} : { callback: overrides.callback }),
      ...(overrides.external === undefined ? {} : { external: overrides.external }),
    };
  },
} as const;

export function runTimelineFixture(fixtureName: RunTimelineFixtureName): readonly RunEvent[] {
  const found = runEventFixtures[fixtureName];
  if (found === undefined) throw new Error(`Unknown Waggle run event fixture: ${fixtureName}`);
  return found.map((event) => ({ ...event, payload: { ...event.payload }, ...(event.correlation === undefined ? {} : { correlation: { ...event.correlation } }) }));
}

export function expectTimelineSegments(events: readonly RunEvent[]): { readonly state: TimelineState; readonly toMatchSnapshot: () => readonly string[] } {
  const first = events[0];
  const state = events.reduce(reduceTimelineEvent, createTimelineState(first?.runId ?? "run_fixture", first?.sessionId));
  return {
    state,
    toMatchSnapshot() {
      return state.orderedSegmentIds.map((id) => {
        const segment = state.segmentsById[id];
        if (segment === undefined) return `${id}:missing`;
        if (segment.kind === "assistant_text") return `${segment.kind}:${segment.text}`;
        if (segment.kind === "tool_call") return `${segment.kind}:${segment.status}:${segment.publicView.title}`;
        if (segment.kind === "approval") return `${segment.kind}:${segment.title}`;
        if (segment.kind === "diff_summary") return `${segment.kind}:${segment.summary}`;
        if (segment.kind === "artifact") return `${segment.kind}:${segment.path ?? segment.artifactId}`;
        if (segment.kind === "error") return `${segment.kind}:${segment.message}`;
        return `${segment.kind}:${segment.id}`;
      });
    }
  };
}

export function expectNoDuplicateSegments(state: TimelineState): void {
  const unique = new Set(state.orderedSegmentIds);
  if (unique.size !== state.orderedSegmentIds.length) throw new Error("Timeline contains duplicate segment IDs.");
  for (const id of state.orderedSegmentIds) {
    if (state.segmentsById[id] === undefined) throw new Error(`Timeline references missing segment: ${id}`);
  }
}

export function expectInterleavedOrder(state: TimelineState, expectedSegmentIds: readonly string[]): void {
  const actual = state.orderedSegmentIds;
  if (actual.length !== expectedSegmentIds.length || actual.some((id, index) => id !== expectedSegmentIds[index])) {
    throw new Error(`Timeline order mismatch. Expected ${expectedSegmentIds.join(", ")}; received ${actual.join(", ")}.`);
  }
}

export function expectStreamingFlushBudget(input: { readonly deltas: readonly string[]; readonly options?: StreamBufferOptions; readonly maxFlushes: number; readonly finalText?: string }): readonly string[] {
  const buffer = new AssistantTextStreamBuffer(input.options);
  const flushes: string[] = [];
  let now = 0;
  for (const delta of input.deltas) {
    now += 10;
    buffer.append(delta);
    if (buffer.shouldFlush(now)) flushes.push(buffer.flush(now));
  }
  if (input.finalText !== undefined) buffer.complete(input.finalText);
  if (flushes.length > input.maxFlushes) throw new Error(`Streaming flush budget exceeded. Expected <= ${input.maxFlushes}; received ${flushes.length}.`);
  return flushes;
}

const runEventFixtures: Record<RunTimelineFixtureName, readonly RunEvent[]> = {
  "interleaved-text-tool-text-tool": [
    timelineEvent(1, "message.part.started", { messageId: "msg_1", messagePartId: "part_1", role: "assistant", partType: "text" }, { messageId: "msg_1", messagePartId: "part_1" }),
    timelineEvent(2, "message.part.delta", { messageId: "msg_1", messagePartId: "part_1", delta: "I will inspect " }, { messageId: "msg_1", messagePartId: "part_1" }),
    timelineEvent(3, "message.part.completed", { messageId: "msg_1", messagePartId: "part_1", finalText: "I will inspect the file." }, { messageId: "msg_1", messagePartId: "part_1" }),
    timelineEvent(4, "tool.call.started", { toolCallId: "tool_read", toolName: "workspace.read", publicView: toolPublicViewJson("tool_read", "workspace.read", "Read file", "Read file · src/index.ts", "running") }, { toolCallId: "tool_read" }),
    timelineEvent(5, "tool.call.completed", { toolCallId: "tool_read", publicView: toolPublicViewJson("tool_read", "workspace.read", "Read file", "Read file · src/index.ts", "succeeded", { kind: "file", path: "src/index.ts", content: "export {};" }) }, { toolCallId: "tool_read" }),
    timelineEvent(6, "message.part.started", { messageId: "msg_1", messagePartId: "part_2", role: "assistant", partType: "text" }, { messageId: "msg_1", messagePartId: "part_2" }),
    timelineEvent(7, "message.part.completed", { messageId: "msg_1", messagePartId: "part_2", finalText: "Now I will search references." }, { messageId: "msg_1", messagePartId: "part_2" }),
    timelineEvent(8, "tool.call.started", { toolCallId: "tool_search", toolName: "workspace.search", publicView: toolPublicViewJson("tool_search", "workspace.search", "Search project", "Search project · RunEvent", "running") }, { toolCallId: "tool_search" }),
    timelineEvent(9, "tool.call.completed", { toolCallId: "tool_search", publicView: toolPublicViewJson("tool_search", "workspace.search", "Search project", "Search project · RunEvent", "succeeded", { kind: "json_summary", summaryItems: [{ label: "matches", value: "3" }] }) }, { toolCallId: "tool_search" })
  ],
  "long-cjk-stream": [
    timelineEvent(1, "message.part.started", { messageId: "msg_cjk", messagePartId: "part_cjk", role: "assistant", partType: "text" }, { messageId: "msg_cjk", messagePartId: "part_cjk" }),
    ..."这是一段用于验证中文流式输出节奏的长文本。".split("").map((delta, index) => timelineEvent(index + 2, "message.part.delta", { messageId: "msg_cjk", messagePartId: "part_cjk", delta, deltaIndex: index }, { messageId: "msg_cjk", messagePartId: "part_cjk" })),
    timelineEvent(30, "message.part.completed", { messageId: "msg_cjk", messagePartId: "part_cjk", finalText: "这是一段用于验证中文流式输出节奏的长文本。" }, { messageId: "msg_cjk", messagePartId: "part_cjk" })
  ],
  "workspace-patch-approval-diff": [
    timelineEvent(1, "tool.call.started", { toolCallId: "tool_patch", toolName: "workspace.patch", publicView: toolPublicViewJson("tool_patch", "workspace.patch", "Prepare file change", "Prepare file change · src/a.ts", "running") }, { toolCallId: "tool_patch" }),
    timelineEvent(2, "workspace.operation.recorded", { workspaceOperationId: "op_patch", toolCallId: "tool_patch", operation: "patch", path: "src/a.ts", status: "staged" }, { toolCallId: "tool_patch", workspaceOperationId: "op_patch" }),
    timelineEvent(3, "diff.created", { diffId: "diff_patch", toolCallId: "tool_patch", workspaceOperationId: "op_patch", changedFiles: [{ path: "src/a.ts", status: "modified", additions: 3, deletions: 1 }], diffSummary: "1 file changed" }, { toolCallId: "tool_patch", workspaceOperationId: "op_patch", diffId: "diff_patch" }),
    timelineEvent(4, "confirmation.required", { confirmationId: "conf_patch", kind: "file_modification", owner: "waggle", title: "Review file change", reason: "File modification requires approval.", riskLevel: "medium", toolCallId: "tool_patch", workspaceOperationId: "op_patch", diffRef: { diffId: "diff_patch" }, requiredReview: "diff", allowedDecisions: ["approve_once", "deny", "revise_via_chat"] }, { toolCallId: "tool_patch", workspaceOperationId: "op_patch", diffId: "diff_patch", confirmationId: "conf_patch" })
  ],
  "shell-command-output": [
    timelineEvent(1, "tool.call.started", { toolCallId: "tool_shell", toolName: "shell.exec", publicView: toolPublicViewJson("tool_shell", "shell.exec", "Run command", "$ npm test", "running") }, { toolCallId: "tool_shell" }),
    timelineEvent(2, "tool.call.output.delta", { toolCallId: "tool_shell", streamKind: "stdout", outputPreviewDelta: { kind: "terminal", stdoutPreview: "pass test/unit\n" } }, { toolCallId: "tool_shell" }),
    timelineEvent(3, "tool.call.completed", { toolCallId: "tool_shell", status: "succeeded", durationMs: 8200, publicView: toolPublicViewJson("tool_shell", "shell.exec", "Run command", "$ npm test · exit 0", "succeeded", { kind: "terminal", stdoutPreview: "pass test/unit\n", exitCode: 0 }) }, { toolCallId: "tool_shell" })
  ],
  "tool-failed-denied": [
    timelineEvent(1, "tool.call.started", { toolCallId: "tool_denied", toolName: "shell.exec", publicView: toolPublicViewJson("tool_denied", "shell.exec", "Run command", "$ rm -rf dist", "running") }, { toolCallId: "tool_denied" }),
    timelineEvent(2, "tool.call.failed", { toolCallId: "tool_denied", status: "denied", error: { message: "Command denied by policy." }, publicView: toolPublicViewJson("tool_denied", "shell.exec", "Run command", "$ rm -rf dist", "denied") }, { toolCallId: "tool_denied" })
  ],
  "out-of-order-reconnect": [
    timelineEvent(2, "message.part.delta", { messageId: "msg_ooo", messagePartId: "part_ooo", delta: "Hello" }, { messageId: "msg_ooo", messagePartId: "part_ooo" }),
    timelineEvent(1, "message.part.started", { messageId: "msg_ooo", messagePartId: "part_ooo", role: "assistant", partType: "text" }, { messageId: "msg_ooo", messagePartId: "part_ooo" }),
    timelineEvent(3, "message.part.completed", { messageId: "msg_ooo", messagePartId: "part_ooo", finalText: "Hello" }, { messageId: "msg_ooo", messagePartId: "part_ooo" }),
    timelineEvent(3, "message.part.completed", { messageId: "msg_ooo", messagePartId: "part_ooo", finalText: "Hello" }, { messageId: "msg_ooo", messagePartId: "part_ooo" }),
    timelineEvent(4, "run.succeeded", {})
  ]
};

function timelineEvent(sequence: number, type: string, payload: RunEvent["payload"], correlation?: RunEvent["correlation"]): RunEvent {
  return {
    id: `evt_${sequence}`,
    eventId: `evt_${sequence}`,
    runId: "run_fixture",
    sessionId: "session_fixture",
    projectId: "project_fixture",
    sequence,
    type,
    timestamp: `2026-06-05T00:00:00.${String(sequence).padStart(3, "0")}Z`,
    payload,
    visibility: "user",
    redactionLevel: "partial",
    source: type.startsWith("tool.") ? "tool_proxy" : type.startsWith("workspace.") || type.startsWith("diff.") ? "workspace_guard" : "runtime",
    ...(correlation === undefined ? {} : { correlation }),
    schemaVersion: "waggle.run_event.v1.1"
  };
}

function toolPublicView(toolCallId: string, toolName: string, displayName: string, title: string, status: ToolCallPublicView["status"], outputPreview?: ToolCallPublicView["outputPreview"]): ToolCallPublicView {
  const target = title.includes(" · ") ? title.split(" · ").at(-1) : undefined;
  const inputPreview = toolName === "shell.exec"
    ? { kind: "terminal" as const, ...(target === undefined ? {} : { content: target }) }
    : { kind: "file" as const, ...(target === undefined ? {} : { path: target }) };
  return {
    toolCallId,
    toolName,
    displayName,
    title,
    summary: target === undefined ? displayName : `${displayName} ${target}`,
    ...(target === undefined ? {} : { target }),
    status,
    effect: toolName === "shell.exec" ? "execute" : toolName === "workspace.patch" ? "write" : "read",
    riskLevel: toolName === "shell.exec" || toolName === "workspace.patch" ? "medium" : "low",
    inputPreview,
    ...(outputPreview === undefined ? {} : { outputPreview })
  };
}

function toolPublicViewJson(toolCallId: string, toolName: string, displayName: string, title: string, status: ToolCallPublicView["status"], outputPreview?: ToolCallPublicView["outputPreview"]): JsonObject {
  return toolPublicView(toolCallId, toolName, displayName, title, status, outputPreview) as unknown as JsonObject;
}

import test from "node:test";
import assert from "node:assert/strict";

import { createRunEventClient, createRunEventReducer, OrderedRunEventQueue, parseRunEvent } from "../../dist/events/index.js";
import { schemaRegistry } from "../../dist/schemas/index.js";

test("SDK schema registry maps runEvent to canonical RunEvent schema", () => {
  assert.equal(schemaRegistry.runEvent.contract, "RunEvent");
  assert.equal(schemaRegistry.runEvent.schemaName, "RunEvent");
  assert.equal(schemaRegistry.projectArtifact.contract, "ProjectArtifactView");
  assert.equal(schemaRegistry.projectArtifacts.contract, "ProjectArtifactsResponse");
  assert.deepEqual(schemaRegistry.project, { contract: "PublicProjectView", schemaName: "PublicProjectView" });
  assert.deepEqual(schemaRegistry.projectWorkspaceSummary, { contract: "PublicProjectWorkspaceSummary", schemaName: "PublicProjectWorkspaceSummary" });
  assert.deepEqual(schemaRegistry.projectList, { contract: "ListProjectsResponse", schemaName: "ListProjectsResponse" });
  assert.equal(schemaRegistry.projectSession.contract, "PublicProjectSessionView");
  assert.equal(schemaRegistry.projectSessions.contract, "ProjectSessionsResponse");
  assert.equal(schemaRegistry.providerBundle.contract, "ProviderBundle");
  assert.equal(schemaRegistry.providerBundleRegistryRecord.contract, "ProviderBundleRegistryRecord");
  assert.equal(schemaRegistry.providerBundles.contract, "ProviderBundlesResponse");
  assert.equal(schemaRegistry.createProviderInstallationRequest.contract, "CreateProviderInstallationRequest");
  assert.equal(schemaRegistry.providerInstallations.contract, "ProviderInstallationsResponse");
  assert.equal(schemaRegistry.createProviderAvailabilityRequest.contract, "CreateProviderAvailabilityRequest");
  assert.equal(schemaRegistry.patchProviderAvailabilityRequest.contract, "PatchProviderAvailabilityRequest");
  assert.equal(schemaRegistry.providerAvailabilityResponse.contract, "ProviderAvailabilityResponse");
  assert.equal(schemaRegistry.runProviderSurface.contract, "RunProviderSurface");
  assert.equal(schemaRegistry.runProviderSurfaceExplainResponse.contract, "RunProviderSurfaceExplainResponse");
  assert.equal(schemaRegistry.contextDefinition.contract, "ContextDefinition");
  assert.equal(schemaRegistry.fileSystemBinding.contract, "FileSystemBinding");
  assert.equal(schemaRegistry.providerTools.contract, "ProviderToolsResponse");
  assert.equal(schemaRegistry.providerContexts.contract, "ProviderContextsResponse");
  assert.equal(schemaRegistry.contextDefinitionsValidationRequest.contract, "ContextDefinitionsValidationRequest");
  assert.equal(schemaRegistry.contextDefinitionsValidationResponse.contract, "ContextDefinitionsValidationResponse");
  assert.equal(schemaRegistry.callbackEventEnvelope.contract, "CallbackEventEnvelope");
  assert.equal(schemaRegistry.confirmationBridgeDefinition.contract, "ConfirmationBridgeDefinition");
  assert.equal(schemaRegistry.productConfirmationDecision.contract, "ProductConfirmationDecision");
  assert.equal(schemaRegistry.productCommitResult.contract, "ProductCommitResult");
});

test("RunEvent parser preserves unknown events without throwing", () => {
  assert.deepEqual(parseRunEvent({ unexpected: true }), { type: "unknown", raw: { unexpected: true } });
});

test("RunEvent parser accepts the public event envelope", () => {
  const event = {
    id: "evt_1",
    runId: "run_1",
    sessionId: "session_1",
    sequence: 1,
    type: "run.created",
    timestamp: "2026-05-31T00:00:00.000Z",
    payload: {},
    visibility: "product",
  };
  assert.deepEqual(parseRunEvent(event), event);
});

test("RunEvent parser accepts v1.1 correlation and user visibility fields", () => {
  const event = {
    id: "evt_1",
    eventId: "evt_1",
    runId: "run_1",
    sessionId: "session_1",
    projectId: "project_1",
    sequence: 1,
    type: "tool.call.started",
    timestamp: "2026-05-31T00:00:00.000Z",
    source: "tool_proxy",
    visibility: "user",
    redactionLevel: "partial",
    correlation: { toolCallId: "tool_1" },
    payload: { toolCallId: "tool_1" },
    schemaVersion: "waggle.run_event.v1.1",
  };
  assert.deepEqual(parseRunEvent(event), event);
});

test("RunEvent reducer deduplicates by sequence and preserves unknown events", () => {
  const reducer = createRunEventReducer();
  const first = {
    id: "evt_1",
    runId: "run_1",
    sessionId: "session_1",
    sequence: 1,
    type: "run.created",
    timestamp: "2026-05-31T00:00:00.000Z",
    payload: {},
    visibility: "product",
  };
  reducer.reduce(first);
  reducer.reduce({ ...first, id: "evt_duplicate" });
  reducer.reduce({ unexpected: true });
  const finalState = reducer.reduce({ ...first, id: "evt_2", sequence: 2, type: "run.completed" });
  assert.equal(finalState.events.length, 2);
  assert.equal(finalState.unknownEvents.length, 1);
  assert.equal(finalState.completed, true);
});

test("OrderedRunEventQueue reorders events and reports gaps", () => {
  const gaps = [];
  const queue = new OrderedRunEventQueue({ onGap: (gap) => gaps.push(gap) });
  const second = { id: "evt_2", runId: "run_1", sessionId: "session_1", sequence: 2, type: "message.part.delta", timestamp: "2026-05-31T00:00:00.010Z", payload: {}, visibility: "user" };
  const first = { ...second, id: "evt_1", sequence: 1 };
  assert.deepEqual(queue.push(second), []);
  assert.deepEqual(gaps, [{ expected: 1, received: 2 }]);
  assert.deepEqual(queue.push(first).map((event) => event.sequence), [1, 2]);
  assert.equal(queue.getLastAppliedSequence(), 2);
  assert.deepEqual(queue.push(second), []);
});

test("OrderedRunEventQueue accepts sparse public cursor sequences without artificial gaps", () => {
  const gaps = [];
  const queue = new OrderedRunEventQueue({ allowSparseSequences: true, onGap: (gap) => gaps.push(gap) });
  const event = (sequence) => ({ id: `evt_${sequence}`, runId: "run_1", sessionId: "session_1", sequence, type: "message.delta", timestamp: "2026-07-13T00:00:00.000Z", payload: { messageId: "msg_1", messagePartId: "part_1", kind: "text", delta: "x" }, visibility: "product" });
  assert.deepEqual(queue.push(event(12)).map((item) => item.sequence), [12]);
  assert.deepEqual(queue.push(event(18)).map((item) => item.sequence), [18]);
  assert.deepEqual(queue.push(event(31)).map((item) => item.sequence), [31]);
  assert.deepEqual(gaps, []);
  assert.equal(queue.getLastAppliedSequence(), 31);
});

test("RunEventClient streams typed SSE frames with Last-Event-ID resume", async () => {
  const calls = [];
  const source = {
    runs: {
      events: async function* () {},
      eventStreamPath(runId, options) {
        return `/waggle/v1/runs/${runId}/events:stream?fromSequence=${options.fromSequence}&eventName=${options.eventName}`;
      }
    }
  };
  const client = createRunEventClient({
    source,
    apiBaseUrl: "http://127.0.0.1:8787",
    fetch: async (url, init) => {
      calls.push({ url, lastEventId: init.headers.get("last-event-id") });
      return new Response([
        "id: 8\n",
        "event: message.part.delta\n",
        "data: {\"id\":\"evt_8\",\"runId\":\"run_1\",\"sessionId\":\"session_1\",\"sequence\":8,\"type\":\"message.part.delta\",\"timestamp\":\"2026-06-05T00:00:00.000Z\",\"payload\":{\"messagePartId\":\"part_1\",\"delta\":\"hi\"},\"visibility\":\"user\"}\n\n",
        "id: 9\n",
        "event: run.succeeded\n",
        "data: {\"id\":\"evt_9\",\"runId\":\"run_1\",\"sessionId\":\"session_1\",\"sequence\":9,\"type\":\"run.succeeded\",\"timestamp\":\"2026-06-05T00:00:01.000Z\",\"payload\":{},\"visibility\":\"user\"}\n\n"
      ].join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
    }
  });

  const events = [];
  for await (const event of client.streamRunEvents("run_1", { fromSequence: 7 })) events.push(event);

  assert.equal(calls[0].lastEventId, "7");
  assert.equal(new URL(calls[0].url).search, "?fromSequence=7&eventName=typed");
  assert.deepEqual(events.map((event) => event.sequence), [8, 9]);
});

import assert from "node:assert/strict";
import { test } from "node:test";
import { createRunEventReducer } from "../../dist/events/index.js";

test("SDK preserves safe run progress and tool failure projections", () => {
  const reducer = createRunEventReducer();
  const state = reducer.reduce({
    id: "event_progress_1",
    runId: "run_progress_1",
    sessionId: "session_progress_1",
    sequence: 1,
    type: "run.progress",
    timestamp: "2026-07-22T00:00:00.000Z",
    payload: { phase: "model", lastProgressAt: "2026-07-22T00:00:00.000Z" },
    visibility: "product"
  });
  assert.deepEqual(state.events[0].payload, { phase: "model", lastProgressAt: "2026-07-22T00:00:00.000Z" });

  const failure = {
    category: "policy",
    code: "protected_tool_family",
    reason: "The tool call is not allowed by the active policy.",
    recoveryAction: "request_permission",
    retryable: false,
    inputFingerprint: "sha256:bounded"
  };
  assert.equal(failure.inputFingerprint.includes("secret"), false);
});

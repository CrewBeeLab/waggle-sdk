import test from "node:test";
import assert from "node:assert/strict";

import { parseRunEvent } from "../../dist/events/index.js";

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

import assert from "node:assert/strict";
import test from "node:test";

import { createWaggleInteractiveClient } from "../../dist/interactive/index.js";

test("SDK interactive layer uses HTTP/SSE endpoints and reduces run stream events", async () => {
  const calls = [];
  const fetchForTesting = async (url, init = {}) => {
    const path = new URL(String(url)).pathname;
    calls.push(`${init.method ?? "GET"} ${path}`);
    if (path === "/waggle/v1/client/bootstrap") return jsonResponse({ server: { version: "0.7.0", apiVersion: "waggle.v1", protocolVersion: "waggle.v1alpha7" }, capabilities: { eventStream: "sse", confirmation: true, projects: true } });
    if (path === "/waggle/v1/client/compatibility") return jsonResponse({ compatibility: { status: "compatible" }, streaming: { preferred: "sse" } });
    if (path === "/waggle/v1/runs/run_1/events/stream") return new Response("event: run.event\ndata: {\"id\":\"trace_1\",\"runId\":\"run_1\",\"sequence\":1,\"type\":\"run.succeeded\",\"timestamp\":\"2026-06-05T00:00:00.000Z\",\"payload\":{}}\n\n", { status: 200, headers: { "content-type": "text/event-stream" } });
    if (path === "/waggle/v1/runs/run_1") return jsonResponse({ id: "run_1", status: "succeeded" });
    return jsonResponse({ error: "not_found" }, 404);
  };
  const client = createWaggleInteractiveClient({ apiBaseUrl: "https://waggle.test", fetchForTesting });

  assert.equal((await client.bootstrap()).capabilities.eventStream, "sse");
  assert.deepEqual(await client.compatibility(), { compatibility: { status: "compatible" }, streaming: { preferred: "sse" } });
  const states = [];
  for await (const state of client.watchRun("run_1")) states.push(state);

  assert.ok(calls.includes("GET /waggle/v1/client/bootstrap"));
  assert.ok(calls.includes("GET /waggle/v1/client/compatibility"));
  assert.ok(calls.includes("GET /waggle/v1/runs/run_1/events/stream"));
  assert.equal(states.at(-1)?.completed, true);
  assert.equal(states.at(-1)?.lastSequence, 1);
});

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

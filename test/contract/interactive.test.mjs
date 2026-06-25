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
    if (path === "/waggle/v1/doctor") return jsonResponse({ status: "ok" });
    if (path === "/waggle/v1/projects/project_1/doctor") return jsonResponse({ status: "ok", project: { projectId: "project_1" } });
    if (path === "/waggle/v1/runs/run_1/events:stream") return new Response([
      "event: run.event\ndata: {\"id\":\"trace_1\",\"runId\":\"run_1\",\"sequence\":1,\"type\":\"message.delta\",\"timestamp\":\"2026-06-05T00:00:00.000Z\",\"payload\":{\"content\":\"Thinking\"}}\n\n",
      "event: run.event\ndata: {\"id\":\"trace_2\",\"runId\":\"run_1\",\"sequence\":2,\"type\":\"tool.call.started\",\"timestamp\":\"2026-06-05T00:00:00.100Z\",\"payload\":{\"toolName\":\"sample.read\"}}\n\n",
      "event: run.event\ndata: {\"id\":\"trace_3\",\"runId\":\"run_1\",\"sequence\":3,\"type\":\"tool.call.completed\",\"timestamp\":\"2026-06-05T00:00:00.200Z\",\"payload\":{\"toolName\":\"sample.read\"}}\n\n",
      "event: run.event\ndata: {\"id\":\"trace_4\",\"runId\":\"run_1\",\"sequence\":4,\"type\":\"run.succeeded\",\"timestamp\":\"2026-06-05T00:00:00.300Z\",\"payload\":{}}\n\n"
    ].join(""), { status: 200, headers: { "content-type": "text/event-stream" } });
    if (path === "/waggle/v1/runs/run_1") return jsonResponse({ id: "run_1", status: "succeeded" });
    return jsonResponse({ error: "not_found" }, 404);
  };
  const client = createWaggleInteractiveClient({ apiBaseUrl: "https://waggle.test", fetchForTesting });

  assert.equal((await client.bootstrap()).capabilities.eventStream, "sse");
  assert.deepEqual(await client.compatibility(), { compatibility: { status: "compatible" }, streaming: { preferred: "sse" } });
  assert.equal((await client.doctor()).status, "ok");
  assert.equal((await client.projectDoctor("project_1")).status, "ok");
  const states = [];
  for await (const state of client.watchRun("run_1")) states.push(state);

  assert.ok(calls.includes("GET /waggle/v1/client/bootstrap"));
  assert.ok(calls.includes("GET /waggle/v1/client/compatibility"));
  assert.ok(calls.includes("GET /waggle/v1/doctor"));
  assert.ok(calls.includes("GET /waggle/v1/projects/project_1/doctor"));
  assert.ok(calls.includes("GET /waggle/v1/runs/run_1/events:stream"));
  assert.equal(states.at(-1)?.completed, true);
  assert.equal(states.at(-1)?.lastSequence, 4);
  assert.deepEqual(states.at(-1)?.events.filter((event) => event.kind === "run_event").map((event) => event.type), ["message.delta", "tool.call.started", "tool.call.completed", "run.succeeded"]);
});

test("SDK interactive layer creates local projects and falls back to polling after non-terminal SSE replay", async () => {
  const calls = [];
  const fetchForTesting = async (url, init = {}) => {
    const parsed = new URL(String(url));
    const path = parsed.pathname;
    calls.push(`${init.method ?? "GET"} ${path}${parsed.search}`);
    if (path === "/waggle/v1/projects" && (init.method ?? "GET") === "GET") return jsonResponse({ projects: [] });
    if (path === "/waggle/v1/projects" && init.method === "POST") return jsonResponse({ project: { projectId: "prj_1", displayName: "repo", status: "active", metadata: { createdFromTemplate: "desktop-default" }, createdAt: "2026-06-05T00:00:00.000Z", updatedAt: "2026-06-05T00:00:00.000Z" } }, 201);
    if (path === "/waggle/v1/runs/run_2/events:stream") return new Response("event: run.event\ndata: {\"id\":\"trace_1\",\"runId\":\"run_2\",\"sequence\":1,\"type\":\"run.running\",\"timestamp\":\"2026-06-05T00:00:00.000Z\",\"payload\":{}}\n\nevent: run.heartbeat\ndata: {\"runId\":\"run_2\",\"after\":1}\n\n", { status: 200, headers: { "content-type": "text/event-stream" } });
    if (path === "/waggle/v1/runs/run_2/events") return jsonResponse({ events: [{ id: "trace_2", runId: "run_2", sessionId: "session_1", sequence: 2, type: "run.succeeded", timestamp: "2026-06-05T00:00:01.000Z", payload: {}, visibility: "product" }] });
    if (path === "/waggle/v1/runs/run_2") return jsonResponse({ id: "run_2", status: "succeeded" });
    return jsonResponse({ error: "not_found" }, 404);
  };
  const client = createWaggleInteractiveClient({ apiBaseUrl: "https://waggle.test", fetchForTesting });

  const project = await client.resolveProject({ templateId: "desktop-default", filesystem: { driver: "process_local", placement: "desktop_local", rootRef: "/repo", accessMode: "staged_write", shellMode: "ask" } });
  assert.equal(project.projectId, "prj_1");

  const states = [];
  for await (const state of client.watchRun("run_2")) states.push(state);

  assert.ok(calls.includes("POST /waggle/v1/projects"));
  assert.ok(calls.includes("GET /waggle/v1/runs/run_2/events:stream"));
  assert.ok(calls.includes("GET /waggle/v1/runs/run_2/events?fromSequence=1"));
  assert.equal(states.at(-1)?.completed, true);
  assert.equal(states.at(-1)?.lastSequence, 2);
});

test("SDK interactive layer exposes confirmation controller helpers", async () => {
  const calls = [];
  const fetchForTesting = async (url, init = {}) => {
    const parsed = new URL(String(url));
    calls.push({ method: init.method ?? "GET", path: parsed.pathname, body: init.body });
    if (parsed.pathname === "/waggle/v1/runs/run_3/confirmations" && (init.method ?? "GET") === "GET") {
      return jsonResponse({ confirmations: [{ id: "conf_pending", runId: "run_3", status: "pending" }, { id: "conf_done", runId: "run_3", status: "decided", decision: { decision: "confirmed" } }] });
    }
    if (parsed.pathname === "/waggle/v1/runs/run_3/confirmations/conf_pending/decide") return jsonResponse({ ok: true });
    return jsonResponse({ error: "not_found" }, 404);
  };
  const client = createWaggleInteractiveClient({ apiBaseUrl: "https://waggle.test", fetchForTesting });

  assert.deepEqual((await client.listPendingConfirmations("run_3")).map((confirmation) => confirmation.id), ["conf_pending"]);
  await client.approveConfirmation("run_3", "conf_pending", { decidedBy: "user_1", reason: "test approval" });
  await client.denyConfirmation("run_3", "conf_pending", { decidedBy: "user_1", reason: "test denial" });

  const decisions = calls.filter((call) => call.path.endsWith("/decide")).map((call) => JSON.parse(call.body));
  assert.deepEqual(decisions.map((decision) => decision.decision), ["approve", "deny"]);
  assert.equal(decisions[0].decidedBy, "user_1");
});

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

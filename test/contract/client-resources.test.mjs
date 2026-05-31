import test from "node:test";
import assert from "node:assert/strict";

import { createWaggleClient } from "../../dist/client/index.js";

test("SDK client exposes current resource namespaces and routes", async () => {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET", body: init.body });
    return new Response(JSON.stringify({ ok: true }), { status: 200, headers: { "content-type": "application/json" } });
  };
  const client = createWaggleClient({ baseUrl: "https://waggle.test/", fetch, auth: { type: "bearer", token: "secret" } });

  await client.health.get();
  await client.compatibility.get();
  await client.protocol.openapi();
  await client.protocol.schema("BusinessEffectProposal");
  await client.productIntegrations.list();
  await client.productIntegrations.verify("sample-product");
  await client.agentPackages.validateVersion("sample.assistant", "1.0.0");
  await client.sessions.sessionWorld("session_1");
  await client.runs.create({ sessionId: "session_1", input: {} });
  await client.runs.runPermissionBoundary("run_1");
  await client.runs.confirm("run_1", { proposalId: "proposal_1", decision: "confirmed", confirmedBy: "user_1" });
  await client.explain.toolCall({ runId: "run_1", toolName: "sample.resources.search" });

  assert.deepEqual(calls.map((call) => `${call.method} ${new URL(call.url).pathname}`), [
    "GET /waggle/v1/health",
    "GET /waggle/v1/compatibility",
    "GET /waggle/v1/openapi.json",
    "GET /waggle/v1/schemas/BusinessEffectProposal.json",
    "GET /waggle/v1/product-integrations",
    "POST /waggle/v1/product-integrations/sample-product/verify",
    "POST /waggle/v1/packages/sample.assistant/versions/1.0.0/validate",
    "GET /waggle/v1/sessions/session_1/session-world",
    "POST /waggle/v1/sessions/session_1/runs",
    "GET /waggle/v1/runs/run_1/run-permission-boundary",
    "POST /waggle/v1/runs/run_1/confirm",
    "POST /waggle/v1/dev/explain/tool-call",
  ]);
});

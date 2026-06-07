import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

import { businessEffectProposal, createToolProvider, defineTool, hmacVerifier, requireIdempotencyKey, serviceTokenVerifier, toolResult } from "../../dist/tool-provider/index.js";

test("tool-provider helpers define tools and verify service-token requests", () => {
  const tool = defineTool({ name: "sample.resources.search", handler: () => toolResult.ok([]) });
  const provider = createToolProvider([tool], { serviceToken: "secret" });
  assert.equal(provider.getTool("sample.resources.search"), tool);
  assert.equal(provider.verifyRequest(new Headers({ authorization: "Bearer secret" })), true);
  assert.equal(provider.verifyRequest(new Headers({ authorization: "Bearer wrong" })), false);
  assert.equal(serviceTokenVerifier("secret").verify({ headers: new Headers({ authorization: "Bearer secret" }) }), true);
});

test("tool-provider helpers support guide-style provider builder configuration", async () => {
  const provider = createToolProvider({ productId: "sample-product", verify: serviceTokenVerifier("secret") });
  provider.tool(defineTool({ name: "sample.resources.search", namespace: "sample.resources", effect: "read", riskLevel: "low" }), (input, context) => {
    assert.equal(context.projectId, "project_1");
    assert.equal(context.toolCallId, "tool_call_1");
    return toolResult.ok({ query: input.query }, { redaction: { tracePolicy: "redacted" } });
  });

  const result = await provider.handleRequest({
    headers: new Headers({ authorization: "Bearer secret" }),
    body: JSON.stringify({
      kind: "waggle.product_tool_call",
      productId: "sample-product",
      projectId: "project_1",
      runId: "run_1",
      sessionId: "session_1",
      workspaceId: "ws_1",
      actorUserId: "user_1",
      toolCallId: "tool_call_1",
      runPermissionBoundaryId: "rpb_1",
      toolName: "sample.resources.search",
      input: { query: "hello" }
    })
  });

  assert.equal(result.status, "ok");
  assert.deepEqual(result.output, { query: "hello" });
  assert.deepEqual(result.redaction, { tracePolicy: "redacted" });
});

test("tool-provider helpers require idempotency and construct ask/proposal results", () => {
  assert.equal(requireIdempotencyKey({ runId: "run_1", sessionId: "session_1", workspaceId: "ws_1", actorUserId: "user_1", idempotencyKey: "idem_1" }), "idem_1");
  assert.throws(() => requireIdempotencyKey({ runId: "run_1", sessionId: "session_1", workspaceId: "ws_1", actorUserId: "user_1" }), /idempotency/i);
  const proposal = businessEffectProposal({
    id: "proposal_1",
    runId: "run_1",
    productId: "sample-product",
    workspaceId: "ws_1",
    summary: "Create a product-owned todo.",
    actions: [],
    editable: true,
    riskLevel: "medium",
    sourceRefs: [],
    createdAt: "2026-05-31T00:00:00.000Z",
  });
  assert.equal(proposal.kind, "business_effect_proposal");
  assert.equal(proposal.requiresConfirmation, true);
  assert.deepEqual(toolResult.ask("Needs confirmation", proposal), { status: "ask", reason: "Needs confirmation", businessEffectProposal: proposal });
  assert.deepEqual(toolResult.ask(proposal, { userVisibleText: "Please review" }), { status: "ask", reason: proposal.summary, businessEffectProposal: proposal, userVisibleText: "Please review" });
  assert.deepEqual(toolResult.deny("Outside RunPermissionBoundary"), { status: "deny", reason: "Outside RunPermissionBoundary" });
});

test("tool-provider helper handles Waggle Tool Proxy request envelopes", async () => {
  const tool = defineTool({
    name: "sample.resources.search",
    handler: (input, context) => {
      assert.equal(context.runId, "run_1");
      assert.equal(context.idempotencyKey, "idem_1");
      return { matches: [{ query: input.query }] };
    },
  });
  const provider = createToolProvider([tool], { serviceToken: "secret" });
  const result = await provider.handleRequest({
    headers: new Headers({ authorization: "Bearer secret" }),
    body: JSON.stringify({
      kind: "waggle.product_tool_call",
      runId: "run_1",
      sessionId: "session_1",
      workspaceId: "ws_1",
      actorUserId: "user_1",
      toolCallId: "tool_call_1",
      toolName: "sample.resources.search",
      input: { query: "hello" },
      idempotencyKey: "idem_1",
    }),
  });
  assert.equal(result.status, "ok");
  assert.deepEqual(result.output, { matches: [{ query: "hello" }] });

  const unauthorized = await provider.handleRequest({
    headers: new Headers({ authorization: "Bearer wrong" }),
    body: JSON.stringify({ toolName: "sample.resources.search" }),
  });
  assert.deepEqual(unauthorized, { status: "deny", reason: "tool_provider_request_unauthorized" });
});

test("tool-provider helper verifies HMAC requests and rejects invalid envelopes", async () => {
  const body = JSON.stringify({
    kind: "waggle.product_tool_call",
    runId: "run_1",
    sessionId: "session_1",
    workspaceId: "ws_1",
    actorUserId: "user_1",
    toolCallId: "tool_call_1",
    toolName: "sample.resources.search",
    input: { query: "hello" },
  });
  const signature = `sha256=${createHmac("sha256", "hmac-secret").update(body).digest("hex")}`;
  assert.equal(await hmacVerifier("hmac-secret").verify({ headers: new Headers({ "x-waggle-signature": signature }), body }), true);

  const tool = defineTool({ name: "sample.resources.search", handler: () => ({ matches: [] }) });
  const provider = createToolProvider([tool], { hmacSecret: "hmac-secret" });
  const result = await provider.handleRequest({ headers: new Headers({ "x-waggle-signature": signature }), body });
  assert.equal(result.status, "ok");

  const invalidKindBody = JSON.stringify({ ...JSON.parse(body), kind: "wrong.kind" });
  const invalidKindSignature = `sha256=${createHmac("sha256", "hmac-secret").update(invalidKindBody).digest("hex")}`;
  const invalidKind = await provider.handleRequest({ headers: new Headers({ "x-waggle-signature": invalidKindSignature }), body: invalidKindBody });
  assert.deepEqual(invalidKind, { status: "error", error: "tool_provider_request_kind_invalid" });
});

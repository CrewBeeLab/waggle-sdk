import test from "node:test";
import assert from "node:assert/strict";

import { createMockWaggleClient, expectToolProviderContract, expectValidManifest, fixtures } from "../../dist/testing/index.js";
import { defineTool, toolResult } from "../../dist/tool-provider/index.js";

test("testing kit provides valid fixtures and a mock client", async () => {
  assert.equal(expectValidManifest(fixtures.minimalProductApi()).ok, true);
  assert.equal(expectValidManifest(fixtures.minimalAgentPackage()).ok, true);
  assert.equal(expectValidManifest(fixtures.minimalToolDefinition()).ok, true);
  const client = createMockWaggleClient({ "GET /waggle/v1/health": { status: "ok" } });
  assert.deepEqual(await client.health.get(), { status: "ok" });
});

test("testing kit validates tool-provider contracts", () => {
  const tool = defineTool({ name: "sample.resources.search", handler: () => toolResult.ok([]) });
  assert.doesNotThrow(() => expectToolProviderContract([tool]));
});

test("testing kit exposes signed and unsigned tool-provider contract checks", async () => {
  const tool = defineTool({ name: "sample.resources.search", handler: () => toolResult.ok([]) });
  const contract = expectToolProviderContract([tool]);
  await contract.toAcceptValidSignedRequest();
  await contract.toRejectUnsignedRequest();
});

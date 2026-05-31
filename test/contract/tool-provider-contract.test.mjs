import test from "node:test";
import assert from "node:assert/strict";

import { createToolProvider, defineTool, toolResult } from "../../dist/tool-provider/index.js";

test("tool-provider helpers define tools and verify service-token requests", () => {
  const tool = defineTool({ name: "sample.resources.search", handler: () => toolResult.ok([]) });
  const provider = createToolProvider([tool], { serviceToken: "secret" });
  assert.equal(provider.getTool("sample.resources.search"), tool);
  assert.equal(provider.verifyRequest(new Headers({ authorization: "Bearer secret" })), true);
  assert.equal(provider.verifyRequest(new Headers({ authorization: "Bearer wrong" })), false);
});

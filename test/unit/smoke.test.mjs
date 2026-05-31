import test from "node:test";
import assert from "node:assert/strict";

test("SDK unit test placeholder is active", () => {
  assert.equal("@waggle-ai/sdk".startsWith("@waggle-ai/"), true);
});

import test from "node:test";
import assert from "node:assert/strict";

const subpaths = [
  "../../dist/index.js",
  "../../dist/client/index.js",
  "../../dist/contracts/index.js",
  "../../dist/schemas/index.js",
  "../../dist/validators/index.js",
  "../../dist/events/index.js",
  "../../dist/interactive/index.js",
  "../../dist/view/index.js",
  "../../dist/node/index.js",
  "../../dist/tool-provider/index.js",
  "../../dist/webhooks/index.js",
  "../../dist/testing/index.js",
  "../../dist/errors/index.js",
  "../../dist/product-positioning/index.js",
  "../../dist/generated/index.js",
];

test("published package subpath exports have built import targets", async () => {
  for (const subpath of subpaths) {
    const module = await import(subpath);
    assert.equal(typeof module, "object", subpath);
  }
});

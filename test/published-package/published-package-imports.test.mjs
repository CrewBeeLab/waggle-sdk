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
  "../../dist/doctor/index.js",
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

test("root export exposes browser-safe public SDK surface", async () => {
  const module = await import("../../dist/index.js");
  assert.equal(typeof module.createWaggleClient, "function");
  assert.equal(typeof module.createWaggleInteractiveClient, "function");
  assert.equal(typeof module.runWaggleDoctor, "function");
  assert.equal(typeof module.validateCreateProjectRunRequest, "function");
  assert.equal(typeof module.parseRunEvent, "function");
  assert.equal(typeof module.toBoundaryView, "function");
  assert.equal("createLocalProjectRef" in module, false, "node helpers must remain under @crewbeelab/waggle-sdk/node only");
});

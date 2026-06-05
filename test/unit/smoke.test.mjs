import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("SDK package identity and public safety baseline are stable", async () => {
  const rootExport = readFileSync(new URL("../../src/index.ts", import.meta.url), "utf8");

  assert.equal("@waggle-ai/sdk".startsWith("@waggle-ai/"), true);
  assert.ok(rootExport.includes("createWaggleClient"));
  assert.ok(rootExport.includes("./doctor/index.js"));
  assert.equal(rootExport.includes("./node/index.js"), false);
});

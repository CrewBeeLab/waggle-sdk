import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

test("published bootstrap capabilities expose optional attention and active-task flags", () => {
  const tsc = fileURLToPath(new URL("../../node_modules/typescript/bin/tsc", import.meta.url));
  const fixture = fileURLToPath(new URL("./fixtures/bootstrap-capabilities.ts", import.meta.url));
  const result = spawnSync(process.execPath, [
    tsc,
    "--noEmit",
    "--strict",
    "--exactOptionalPropertyTypes",
    "--skipLibCheck",
    "--target",
    "ES2024",
    "--lib",
    "ES2024,DOM",
    "--module",
    "NodeNext",
    "--moduleResolution",
    "NodeNext",
    fixture
  ], { encoding: "utf8" });

  assert.equal(result.status, 0, result.stderr || result.stdout);
});

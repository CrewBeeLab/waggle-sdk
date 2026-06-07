import assert from "node:assert/strict";
import test from "node:test";

import { createWaggleClient } from "../../dist/client/index.js";
import { runWaggleDoctor } from "../../dist/doctor/index.js";
import { sdkCompatibility } from "../../dist/index.js";

test("SDK doctor aggregates compatibility, health, server, and project diagnostics", async () => {
  const calls = [];
  const fetch = async (url) => {
    const path = new URL(String(url)).pathname;
    calls.push(path);
    if (path === "/waggle/v1/client/bootstrap") return jsonResponse({ server: { version: "0.7.0", apiVersion: "waggle.v1", protocolVersion: "waggle.v1alpha7" }, capabilities: { eventStream: "sse", confirmation: true, projects: true } });
    if (path === "/waggle/v1/client/compatibility") return jsonResponse({ compatibility: { status: "compatible" }, runtime: { toolProxyOnly: true }, streaming: { fallback: "polling" } });
    if (path === "/waggle/v1/health") return jsonResponse({ status: "ok" });
    if (path === "/waggle/v1/compatibility") return jsonResponse({ waggleVersion: "0.7.0", apiVersion: "waggle.v1", protocolVersion: "waggle.v1alpha7", protocolSha: sdkCompatibility.generatedFromProtocolSha, recommendedSdk: "^0.8.0", supportedSdkRanges: ["^0.7.0", "^0.8.0"], status: "compatible" });
    if (path === "/waggle/v1/doctor") return jsonResponse({ status: "ok", checks: [] });
    if (path === "/waggle/v1/projects/project_1/doctor") return jsonResponse({ status: "ok", projectId: "project_1", workspace: { status: "ok" } });
    return jsonResponse({ error: "not_found" }, 404);
  };
  const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });

  const report = await runWaggleDoctor(client, { projectId: "project_1" });

  assert.equal(report.status, "ok");
  assert.equal(report.sdkVersion, sdkCompatibility.sdkVersion);
  assert.equal(report.compatibility?.compatible, true);
  assert.equal(report.diagnostics.length, 0);
  assert.deepEqual(calls.sort(), ["/waggle/v1/client/bootstrap", "/waggle/v1/client/compatibility", "/waggle/v1/compatibility", "/waggle/v1/doctor", "/waggle/v1/health", "/waggle/v1/projects/project_1/doctor"].sort());
});

test("SDK doctor reports actionable warnings when optional doctor endpoints are missing", async () => {
  const fetch = async (url) => {
    const path = new URL(String(url)).pathname;
    if (path === "/waggle/v1/compatibility") return jsonResponse({ waggleVersion: "0.7.0", apiVersion: "waggle.v1", protocolVersion: "waggle.v1alpha7", protocolSha: sdkCompatibility.generatedFromProtocolSha, recommendedSdk: "^0.8.0", supportedSdkRanges: ["^0.7.0", "^0.8.0"], status: "compatible" });
    if (path === "/waggle/v1/client/bootstrap" || path === "/waggle/v1/client/compatibility" || path === "/waggle/v1/health") return jsonResponse({ ok: true });
    return jsonResponse({ error: "not_found" }, 404);
  };
  const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });

  const report = await runWaggleDoctor(client, { projectId: "project_missing" });

  assert.equal(report.status, "warning");
  assert.ok(report.diagnostics.some((diagnostic) => diagnostic.code === "WAGGLE_DOCTOR_UNAVAILABLE"));
  assert.ok(report.diagnostics.some((diagnostic) => diagnostic.code === "WAGGLE_PROJECT_DOCTOR_UNAVAILABLE"));
});

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

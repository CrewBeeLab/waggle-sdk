import test from "node:test";
import assert from "node:assert/strict";

import { sdkCompatibility } from "../../dist/index.js";
import { createWaggleClient } from "../../dist/client/index.js";
import { waggleClientResourceRoutes } from "../../dist/client/resource-routes.js";
import {
  WaggleAPIConnectionError,
  WaggleAPIConnectionTimeoutError,
  WaggleAPIError,
  WaggleAuthenticationError,
  WaggleBoundaryExpiredError,
  WaggleConflictError,
  WaggleNotFoundError,
  WagglePermissionDeniedError,
  WaggleRateLimitError,
  WaggleToolProviderError,
  WaggleValidationError,
} from "../../dist/errors/index.js";

test("SDK client publishes resource route metadata for drift checks", () => {
  const routeKeys = new Set(waggleClientResourceRoutes.map((route) => `${route.method} ${route.path}`));
  assert.ok(routeKeys.has("GET /waggle/v1/compatibility"));
  assert.ok(routeKeys.has("GET /waggle/v1/active-tasks"));
  assert.ok(routeKeys.has("GET /waggle/v1/attention"));
  assert.ok(routeKeys.has("GET /waggle/v1/doctor"));
  assert.ok(routeKeys.has("GET /waggle/v1/projects/{projectId}/doctor"));
  assert.ok(routeKeys.has("GET /waggle/v1/schemas/{schemaName}.json"));
  assert.ok(routeKeys.has("GET /waggle/v1/model-catalog"));
  assert.ok(routeKeys.has("POST /waggle/v1/model-connections"));
  assert.ok(routeKeys.has("PATCH /waggle/v1/model-connections/{connectionId}"));
  assert.ok(routeKeys.has("POST /waggle/v1/projects"));
  assert.ok(routeKeys.has("GET /waggle/v1/projects"));
  assert.ok(routeKeys.has("POST /waggle/v1/projects:upsert"));
  assert.ok(routeKeys.has("PATCH /waggle/v1/projects/{projectId}"));
  assert.ok(routeKeys.has("POST /waggle/v1/projects/{projectId}/archive"));
  assert.ok(routeKeys.has("GET /waggle/v1/projects/{projectId}/agent-packages"));
  assert.ok(routeKeys.has("POST /waggle/v1/projects/{projectId}/agent-packages"));
  assert.ok(routeKeys.has("GET /waggle/v1/projects/{projectId}/artifacts"));
  assert.ok(routeKeys.has("GET /waggle/v1/projects/{projectId}/artifacts/{artifactId}/content"));
  assert.ok(routeKeys.has("GET /waggle/v1/projects/{projectId}/files"));
  assert.ok(routeKeys.has("GET /waggle/v1/projects/{projectId}/files/content"));
  assert.ok(routeKeys.has("POST /waggle/v1/projects/{projectId}/sessions"));
  assert.ok(routeKeys.has("GET /waggle/v1/projects/{projectId}/sessions"));
  assert.ok(routeKeys.has("POST /waggle/v1/projects/{projectId}/sessions/{sessionId}/archive"));
  assert.ok(routeKeys.has("POST /waggle/v1/projects/{projectId}/runs"));
  assert.ok(routeKeys.has("POST /waggle/v1/runs"));
  assert.ok(routeKeys.has("GET /waggle/v1/runs/{runId}/events:stream"));
  assert.ok(routeKeys.has("GET /waggle/v1/runs/{runId}/evidence"));
  assert.ok(routeKeys.has("GET /waggle/v1/runs/{runId}/governed-evidence"));
  assert.ok(routeKeys.has("GET /waggle/v1/runs/{runId}/tool-calls/{toolCallId}"));
  assert.ok(routeKeys.has("GET /waggle/v1/runs/{runId}/diffs/{diffId}"));
  assert.ok(routeKeys.has("POST /waggle/v1/sessions/{sessionId}/archive"));
  assert.ok(routeKeys.has("GET /waggle/v1/confirmations/{confirmationId}"));
  assert.ok(routeKeys.has("PATCH /waggle/v1/product-integrations/{productId}"));
  assert.ok(routeKeys.has("GET /waggle/v1/product-integrations/{productId}/tools"));
  assert.ok(routeKeys.has("POST /waggle/v1/providers/bundles"));
  assert.ok(routeKeys.has("GET /waggle/v1/providers/bundles/{providerId}"));
  assert.ok(routeKeys.has("POST /waggle/v1/providers/installations"));
  assert.ok(routeKeys.has("GET /waggle/v1/providers/installations/{installationId}"));
  assert.ok(routeKeys.has("POST /waggle/v1/providers/installations/{installationId}/verify"));
  assert.ok(routeKeys.has("POST /waggle/v1/providers/installations/{installationId}/suspend"));
  assert.ok(routeKeys.has("POST /waggle/v1/providers/installations/{installationId}/deprecate"));
  assert.ok(routeKeys.has("POST /waggle/v1/provider-availability"));
  assert.ok(routeKeys.has("GET /waggle/v1/provider-availability"));
  assert.ok(routeKeys.has("PATCH /waggle/v1/provider-availability/{availabilityId}"));
  assert.ok(routeKeys.has("POST /waggle/v1/provider-availability/{availabilityId}/disable"));
  assert.ok(routeKeys.has("GET /waggle/v1/providers/{providerId}/tools"));
  assert.ok(routeKeys.has("GET /waggle/v1/providers/{providerId}/contexts"));
  assert.ok(routeKeys.has("POST /waggle/v1/contexts/validate"));
  assert.ok(routeKeys.has("POST /waggle/v1/sessions/{sessionId}/runs"));
  assert.ok(routeKeys.has("GET /waggle/v1/runs/{runId}/provider-surface"));
  assert.ok(routeKeys.has("GET /waggle/v1/runs/{runId}/provider-surface/explain"));
  assert.ok(routeKeys.has("GET /waggle/v1/runs/{runId}/run-model-surface"));
  assert.ok(routeKeys.has("GET /waggle/v1/runs/{runId}/run-model-surface/explain"));
  assert.ok(routeKeys.has("POST /waggle/v1/runs/{runId}/confirm"));
  assert.ok(routeKeys.has("POST /waggle/v1/explain/tool-call"));
});

test("SDK attention client exposes bounded list and cursor pagination", async () => {
  const calls = [];
  const responses = [
    { items: [{ id: "attn_1", cursor: "cursor_1", projectId: "project_1", sessionId: "session_1", runId: "run_1", kind: "completed", occurredAt: "2026-07-22T01:00:00.000Z", requiresAction: false, title: "Task completed", status: "succeeded" }], nextCursor: "cursor_1", hasMore: true, retention: { mode: "source_event_history", earliestCursor: "cursor_1", latestCursor: "cursor_2" } },
    { items: [{ id: "attn_2", cursor: "cursor_2", projectId: "project_2", sessionId: "session_2", runId: "run_2", kind: "failed", occurredAt: "2026-07-22T02:00:00.000Z", requiresAction: false, title: "Task failed", status: "failed" }], nextCursor: "cursor_2", hasMore: false, retention: { mode: "source_event_history", earliestCursor: "cursor_1", latestCursor: "cursor_2" } }
  ];
  const fetch = async (url) => {
    calls.push(String(url));
    return jsonResponse(responses.shift(), 200);
  };
  const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });
  const pages = [];
  for await (const page of client.attention.pages({ limit: 1, actorRef: "user:sample" })) pages.push(page);

  assert.deepEqual(pages.map((page) => page.items[0].runId), ["run_1", "run_2"]);
  assert.equal(new URL(calls[0]).searchParams.get("limit"), "1");
  assert.equal(new URL(calls[0]).searchParams.get("actorRef"), "user:sample");
  assert.equal(new URL(calls[0]).searchParams.has("afterCursor"), false);
  assert.equal(new URL(calls[1]).searchParams.get("afterCursor"), "cursor_1");
});

test("SDK active task client exposes stable snapshot pagination", async () => {
  const calls = [];
  const responses = [
    { items: [{ projectId: "project_1", sessionId: "session_1", runId: "run_1", status: "running", updatedAt: "2026-07-22T01:00:00.000Z", requiresAction: false, eventSequence: 12 }], snapshotAt: "2026-07-22T02:00:00.000Z", nextCursor: "cursor_1", hasMore: true },
    { items: [{ projectId: "project_2", sessionId: "session_2", runId: "run_2", status: "waiting_confirmation", updatedAt: "2026-07-22T01:30:00.000Z", requiresAction: true, eventSequence: 20 }], snapshotAt: "2026-07-22T02:00:00.000Z", hasMore: false }
  ];
  const fetch = async (url) => {
    calls.push(String(url));
    return jsonResponse(responses.shift(), 200);
  };
  const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });
  const pages = [];
  for await (const page of client.activeTasks.pages({ limit: 1, actorRef: "user:sample" })) pages.push(page);

  assert.deepEqual(pages.map((page) => page.items[0].runId), ["run_1", "run_2"]);
  assert.equal(new URL(calls[0]).searchParams.get("limit"), "1");
  assert.equal(new URL(calls[0]).searchParams.get("actorRef"), "user:sample");
  assert.equal(new URL(calls[0]).searchParams.has("cursor"), false);
  assert.equal(new URL(calls[1]).searchParams.get("cursor"), "cursor_1");
});

test("SDK artifact client exposes stable pages and bounded content options", async () => {
  const calls = [];
  const fetch = async (url) => {
    const parsed = new URL(url);
    calls.push(parsed);
    if (parsed.pathname.endsWith("/content")) {
      return jsonResponse({
        projectId: "project_1",
        artifactId: "artifact_1",
        displayName: "Report",
        kind: "document",
        mediaType: "text/markdown",
        revision: 1,
        purpose: "download",
        encoding: "base64",
        content: "T0s=",
        contentHash: "sha256:test",
        range: { offset: 2, endOffset: 3, length: 2, totalBytes: 4, truncated: false },
        contentDisposition: { type: "attachment", filename: "Report" },
        security: { rendering: "download_only", activeContent: "blocked", scripts: "blocked", externalResources: "blocked" }
      });
    }
    const cursor = parsed.searchParams.get("cursor");
    return jsonResponse(cursor === null
      ? { projectId: "project_1", artifacts: [{ artifactId: "artifact_1" }], truncated: true, nextCursor: "next_1" }
      : { projectId: "project_1", artifacts: [{ artifactId: "artifact_2" }], truncated: false });
  };
  const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });
  const pages = [];
  for await (const page of client.projects.artifactPages("project_1", { actorRef: "user:sample", limit: 1 })) pages.push(page);
  const content = await client.projects.artifactContent("project_1", "artifact_1", { actorRef: "user:sample", purpose: "download", offset: 2, maxBytes: 2 });

  assert.deepEqual(pages.map((page) => page.artifacts[0].artifactId), ["artifact_1", "artifact_2"]);
  assert.equal(calls[0].searchParams.get("actorRef"), "user:sample");
  assert.equal(calls[0].searchParams.get("limit"), "1");
  assert.equal(calls[1].searchParams.get("cursor"), "next_1");
  assert.equal(calls[2].pathname, "/waggle/v1/projects/project_1/artifacts/artifact_1/content");
  assert.equal(calls[2].searchParams.get("purpose"), "download");
  assert.equal(calls[2].searchParams.get("offset"), "2");
  assert.equal(calls[2].searchParams.get("maxBytes"), "2");
  assert.equal(content.contentDisposition.type, "attachment");
});

test("SDK governed evidence client exposes typed stable pages", async () => {
  const calls = [];
  const fetch = async (url) => {
    const parsed = new URL(url);
    calls.push(parsed);
    const cursor = parsed.searchParams.get("cursor");
    return jsonResponse({
      schemaVersion: "waggle.governed_evidence.v1",
      capability: { id: "governed_run_evidence", version: "v1" },
      scope: { projectId: "project_1", sessionId: "session_1", runId: "run_1" },
      status: "succeeded",
      createdAt: "2026-07-22T00:00:00.000Z",
      availableAt: "2026-07-22T00:01:00.000Z",
      availability: "complete",
      summary: { outcome: "succeeded", validation: "passed", stageCount: 1, approvalCounts: { required: 0, approved: 0, denied: 0, pending: 0 }, policyCounts: { allowed: 0, confirmationRequired: 0, denied: 0 }, artifactCount: 0, changeCount: 0 },
      details: [{ kind: "stage", stage: cursor === null ? "accepted" : "terminal", status: "passed", occurredAt: "2026-07-22T00:00:00.000Z" }],
      detailCount: 2,
      truncated: cursor === null,
      ...(cursor === null ? { nextCursor: "next_evidence" } : {}),
      retention: { mode: "project_lifecycle", projectStatus: "active" },
      redaction: { secretsIncluded: false, promptsIncluded: false, rawTraceIncluded: false, toolPayloadsIncluded: false, fileContentIncluded: false, internalExecutionIdsIncluded: false }
    });
  };
  const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });
  const pages = [];
  for await (const page of client.runs.governedEvidencePages("run_1", { actorRef: "user:sample", limit: 1 })) pages.push(page);
  assert.deepEqual(pages.map((page) => page.details[0].stage), ["accepted", "terminal"]);
  assert.equal(calls[0].searchParams.get("actorRef"), "user:sample");
  assert.equal(calls[0].searchParams.get("limit"), "1");
  assert.equal(calls[1].searchParams.get("cursor"), "next_evidence");
});

test("SDK compatibility metadata is concrete and client can evaluate server compatibility", async () => {
  assert.match(sdkCompatibility.generatedFromProtocolSha, /^[a-f0-9]{64}$/);

  const compatibleFetch = async () => jsonResponse({
    waggleVersion: "0.7.0",
    apiVersion: "waggle.v1",
    protocolVersion: "waggle.v1alpha7",
    protocolSha: sdkCompatibility.generatedFromProtocolSha,
    recommendedSdk: "^0.8.0",
    supportedSdkRanges: ["^0.7.0", "^0.8.0"],
    status: "compatible"
  }, 200);
  const compatibleClient = createWaggleClient({ baseUrl: "https://waggle.test", fetch: compatibleFetch, maxRetries: 0 });
  assert.deepEqual(await compatibleClient.compatibility.check(), {
    compatible: true,
    server: await compatibleClient.compatibility.get(),
    sdk: sdkCompatibility,
    issues: [],
    warnings: []
  });

  const incompatibleFetch = async () => jsonResponse({
    waggleVersion: "0.7.0",
    apiVersion: "waggle.v1",
    protocolVersion: "waggle.v1alpha7",
    protocolSha: "0".repeat(64),
    recommendedSdk: "^0.9.0",
    supportedSdkRanges: ["^0.9.0"],
    status: "compatible"
  }, 200);
  const incompatibleClient = createWaggleClient({ baseUrl: "https://waggle.test", fetch: incompatibleFetch, maxRetries: 0 });
  const incompatible = await incompatibleClient.compatibility.check();
  assert.equal(incompatible.compatible, false);
  assert.ok(incompatible.issues.some((issue) => issue.includes("SDK version")));
  assert.ok(incompatible.issues.some((issue) => issue.includes("protocol SHA mismatch")));

  const versionMismatchFetch = async () => jsonResponse({
    waggleVersion: "0.7.0",
    apiVersion: "waggle.v2",
    protocolVersion: "waggle.v2alpha1",
    protocolSha: sdkCompatibility.generatedFromProtocolSha,
    recommendedSdk: "^0.8.0",
    supportedSdkRanges: ["^0.8.0"],
    status: "compatible"
  }, 200);
  const versionMismatchClient = createWaggleClient({ baseUrl: "https://waggle.test", fetch: versionMismatchFetch, maxRetries: 0 });
  const versionMismatch = await versionMismatchClient.compatibility.check();
  assert.equal(versionMismatch.compatible, false);
  assert.ok(versionMismatch.issues.some((issue) => issue.includes("unsupported API version")));
  assert.ok(versionMismatch.issues.some((issue) => issue.includes("unsupported protocol version")));

  const missingShaFetch = async () => jsonResponse({
    waggleVersion: "0.7.0",
    apiVersion: "waggle.v1",
    protocolVersion: "waggle.v1alpha7",
    recommendedSdk: "^0.8.0",
    supportedSdkRanges: ["^0.7.0", "^0.8.0"],
    status: "compatible"
  }, 200);
  const missingShaClient = createWaggleClient({ baseUrl: "https://waggle.test", fetch: missingShaFetch, maxRetries: 0 });
  const missingSha = await missingShaClient.compatibility.check();
  assert.equal(missingSha.compatible, true);
  assert.ok(missingSha.warnings.some((warning) => warning.includes("protocolSha")));

  const looseSha = await incompatibleClient.compatibility.check({ strictProtocolSha: false });
  assert.equal(looseSha.issues.some((issue) => issue.includes("protocol SHA mismatch")), false);
});

test("SDK project list exposes safe workspace summaries in one request", async () => {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET" });
    return jsonResponse({
      projects: [
        { projectId: "project_local", displayName: "Same Name", status: "active", workspaceSummary: { classification: "local_folder", displayPath: "E:\\repo-a" }, createdAt: "2026-07-13T00:00:00.000Z", updatedAt: "2026-07-13T01:00:00.000Z" },
        { projectId: "project_managed", displayName: "Same Name", status: "active", workspaceSummary: { classification: "managed_workspace" }, createdAt: "2026-07-13T00:00:00.000Z", updatedAt: "2026-07-13T02:00:00.000Z" },
        { projectId: "project_product", displayName: "Product", status: "active", workspaceSummary: { classification: "product_workspace" }, createdAt: "2026-07-13T00:00:00.000Z", updatedAt: "2026-07-13T03:00:00.000Z" },
        { projectId: "project_unavailable", displayName: "Unavailable", status: "active", workspaceSummary: { classification: "unavailable" }, createdAt: "2026-07-13T00:00:00.000Z", updatedAt: "2026-07-13T04:00:00.000Z" }
      ]
    });
  };
  const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });
  const response = await client.projects.list();
  assert.equal(response.projects[0].workspaceSummary.displayPath, "E:\\repo-a");
  assert.equal(response.projects[1].workspaceSummary.classification, "managed_workspace");
  assert.equal(response.projects[2].workspaceSummary.classification, "product_workspace");
  assert.equal(response.projects[3].workspaceSummary.classification, "unavailable");
  assert.deepEqual(calls, [{ url: "https://waggle.test/waggle/v1/projects", method: "GET" }]);
});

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
  await client.doctor.get();
  await client.protocol.schema("BusinessEffectProposal");
  await client.traces.get("run_1");
  await client.audits.get("run_1");
  await client.models.catalog();
  await client.models.connections();
  await client.models.connection("mconn_1");
  await client.models.saveConnection({ displayName: "Team Model", providerId: "zai", providerKind: "openai-chat-completions", scope: { type: "system" }, models: { "glm-5.1": {} }, credential: { type: "env_ref", envKey: "ZAI_API_KEY" } });
  await client.models.setConnectionStatus("mconn_1", "disabled");
  await client.projects.list();
  await client.projects.create({ displayName: "Sample Project", templateId: "desktop-default", filesystem: { driver: "process_local", placement: "desktop_local", rootRef: "/repo", accessMode: "staged_write", shellMode: "ask" } });
  await client.projects.upsert({ displayName: "Sample Project", externalRef: "sample:project", external: { provider: "sample" }, templateId: "product-provider-default" });
  await client.projects.get("project_sample_1");
  await client.projects.patch("project_sample_1", { displayName: "Patched Project" });
  await client.projects.archive("project_sample_1");
  await client.projects.doctor("project_sample_1");
  await client.projects.agentPackages("project_sample_1");
  await client.projects.bindAgentPackage("project_sample_1", { packageId: "sample.assistant", versionRange: "^1.0.0" });
  await client.projects.artifacts("project_sample_1");
  await client.projects.files("project_sample_1", { actorRef: "user:sample", path: "src", depth: 2, limit: 50, cursor: "next-page" });
  await client.projects.fileContent("project_sample_1", { actorRef: "user:sample", path: "src/index.ts", startLine: 10, endLine: 20, maxBytes: 64000 });
  await client.projects.createSession("project_sample_1", { agentPackageId: "sample.assistant", actorRef: "user:sample" });
  await client.projects.listSessions("project_sample_1");
  await client.projects.listSessions("project_sample_1", { includeArchived: true });
  await client.projects.getSession("project_sample_1", "session_1");
  await client.projects.archiveSession("project_sample_1", "session_1");
  await client.projects.closeSession("project_sample_1", "session_1");
  await client.projects.createRun("project_sample_1", { agentPackageId: "sample.assistant", actorRef: "user:sample", input: { message: "Run by project route" }, idempotencyKey: "idem_project_route" });
  await client.productIntegrations.list();
  await client.productIntegrations.patch("sample-product", { displayName: "Patched Product" });
  await client.productIntegrations.verify("sample-product");
  await client.productIntegrations.tools("sample-product");
  await client.providers.registerBundle({
    schemaVersion: "waggle.provider-bundle.v0.2",
    providerId: "sample-provider",
    version: "0.1.0",
    displayName: "Sample Provider",
    transport: { protocol: "http", baseUrl: "https://sample-provider.test", auth: { mode: "hmac", credentialScope: "provider_transport_only" } },
    capabilities: { tools: [{ name: "sample.read" }], contexts: [{ key: "sample.current" }] },
    compatibility: { waggleProtocol: "0.7.x", providerSchema: "waggle.provider-bundle.v0.2" }
  });
  await client.providers.listBundles();
  await client.providers.getBundle("sample-provider");
  await client.providers.installations.create({ providerId: "sample-provider", providerVersion: "0.1.0", externalSystemId: "sample-prod", authRef: "secret://sample", transport: { protocol: "http", baseUrl: "https://sample-provider.test", auth: { mode: "hmac", credentialScope: "provider_transport_only" } } });
  await client.providers.installations.list();
  await client.providers.installations.get("pinst_1");
  await client.providers.installations.verify("pinst_1");
  await client.providers.installations.suspend("pinst_1");
  await client.providers.installations.deprecate("pinst_1");
  await client.providers.availability.create({ providerInstallationId: "pinst_1", scope: { type: "project", projectId: "project_sample_1" }, allowedCapabilities: ["sample.*"] });
  await client.providers.availability.list({ scopeType: "project", scopeRef: "project_sample_1" });
  await client.providers.availability.patch("pav_1", { allowedCapabilities: ["sample.read"] });
  await client.providers.availability.disable("pav_1");
  await client.providers.tools("sample-provider");
  await client.providers.contexts("sample-provider");
  await client.providers.validateContext({ key: "sample.current", providerRef: "sample-provider", description: "Sample context", type: "snapshot", outputSchemaRef: "sample.current.schema", freshness: "run_start", redactionPolicyRef: "sample.default", evidencePolicy: "store_ref_hash" });
  await client.agentPackages.listVersions("sample.assistant");
  await client.agentPackages.getVersion("sample.assistant", "1.0.0");
  await client.agentPackages.validateVersion("sample.assistant", "1.0.0");
  await client.sessions.sessionWorld("session_1");
  await client.runs.create({ projectId: "project_sample_1", agentPackageId: "sample.assistant", actorRef: "user:sample", input: { message: "Run by direct route" }, idempotencyKey: "idem_direct_project_run" });
  await client.runs.createForSession({ sessionId: "session_1", agentPackageId: "sample.assistant", agentId: "default", input: {}, model: { providerId: "zai", model: "glm-5.1", credentialRef: { kind: "env", ref: "ZAI_API_KEY" } } });
  await client.runs.runPermissionBoundary("run_1");
  await client.runs.providerSurface("run_1");
  await client.runs.providerSurfaceExplain("run_1");
  await client.runs.runModelSurface("run_1");
  await client.runs.runModelSurfaceExplain("run_1");
  await client.runs.evidence("run_1");
  await client.runs.governedEvidence("run_1", { actorRef: "user:sample", limit: 20, cursor: "opaque" });
  client.runs.eventStreamPath("run_1", { fromSequence: 7, eventName: "typed", visibility: "developer" });
  await client.runs.toolCalls("run_1");
  await client.runs.toolCall("run_1", "tool_1");
  await client.runs.toolCallOutput("run_1", "tool_1");
  await client.runs.rawToolOutput("run_1", "tool_1");
  await client.runs.diff("run_1", "diff_1");
  await client.runs.diffFile("run_1", "diff_1", "src/a.ts");
  await client.runs.execute("run_1", { workerId: "worker_1" });
  await client.runs.confirm("run_1", { proposalId: "proposal_1", decision: "confirmed", confirmedBy: "user_1" });
  await client.confirmations.get("proposal_1");
  await client.confirmations.decide("proposal_1", { decision: "approve", decidedBy: "user_1" });
  await client.explain.toolCall({ runId: "run_1", toolName: "sample.resources.search" });

  assert.deepEqual(calls.map((call) => `${call.method} ${new URL(call.url).pathname}`), [
    "GET /waggle/v1/health",
    "GET /waggle/v1/compatibility",
    "GET /waggle/v1/openapi.json",
    "GET /waggle/v1/doctor",
    "GET /waggle/v1/schemas/BusinessEffectProposal.json",
    "GET /waggle/v1/runs/run_1/trace",
    "GET /waggle/v1/runs/run_1/audit",
    "GET /waggle/v1/model-catalog",
    "GET /waggle/v1/model-connections",
    "GET /waggle/v1/model-connections/mconn_1",
    "POST /waggle/v1/model-connections",
    "PATCH /waggle/v1/model-connections/mconn_1",
    "GET /waggle/v1/projects",
    "POST /waggle/v1/projects",
    "POST /waggle/v1/projects:upsert",
    "GET /waggle/v1/projects/project_sample_1",
    "PATCH /waggle/v1/projects/project_sample_1",
    "POST /waggle/v1/projects/project_sample_1/archive",
    "GET /waggle/v1/projects/project_sample_1/doctor",
    "GET /waggle/v1/projects/project_sample_1/agent-packages",
    "POST /waggle/v1/projects/project_sample_1/agent-packages",
    "GET /waggle/v1/projects/project_sample_1/artifacts",
    "GET /waggle/v1/projects/project_sample_1/files",
    "GET /waggle/v1/projects/project_sample_1/files/content",
    "POST /waggle/v1/projects/project_sample_1/sessions",
    "GET /waggle/v1/projects/project_sample_1/sessions",
    "GET /waggle/v1/projects/project_sample_1/sessions",
    "GET /waggle/v1/projects/project_sample_1/sessions/session_1",
    "POST /waggle/v1/projects/project_sample_1/sessions/session_1/archive",
    "POST /waggle/v1/projects/project_sample_1/sessions/session_1/close",
    "POST /waggle/v1/projects/project_sample_1/runs",
    "GET /waggle/v1/product-integrations",
    "PATCH /waggle/v1/product-integrations/sample-product",
    "POST /waggle/v1/product-integrations/sample-product/verify",
    "GET /waggle/v1/product-integrations/sample-product/tools",
    "POST /waggle/v1/providers/bundles",
    "GET /waggle/v1/providers/bundles",
    "GET /waggle/v1/providers/bundles/sample-provider",
    "POST /waggle/v1/providers/installations",
    "GET /waggle/v1/providers/installations",
    "GET /waggle/v1/providers/installations/pinst_1",
    "POST /waggle/v1/providers/installations/pinst_1/verify",
    "POST /waggle/v1/providers/installations/pinst_1/suspend",
    "POST /waggle/v1/providers/installations/pinst_1/deprecate",
    "POST /waggle/v1/provider-availability",
    "GET /waggle/v1/provider-availability",
    "PATCH /waggle/v1/provider-availability/pav_1",
    "POST /waggle/v1/provider-availability/pav_1/disable",
    "GET /waggle/v1/providers/sample-provider/tools",
    "GET /waggle/v1/providers/sample-provider/contexts",
    "POST /waggle/v1/contexts/validate",
    "GET /waggle/v1/packages/sample.assistant/versions",
    "GET /waggle/v1/packages/sample.assistant/versions/1.0.0",
    "POST /waggle/v1/packages/sample.assistant/versions/1.0.0/validate",
    "GET /waggle/v1/sessions/session_1/session-world",
    "POST /waggle/v1/runs",
    "POST /waggle/v1/sessions/session_1/runs",
    "GET /waggle/v1/runs/run_1/run-permission-boundary",
    "GET /waggle/v1/runs/run_1/provider-surface",
    "GET /waggle/v1/runs/run_1/provider-surface/explain",
    "GET /waggle/v1/runs/run_1/run-model-surface",
    "GET /waggle/v1/runs/run_1/run-model-surface/explain",
    "GET /waggle/v1/runs/run_1/evidence",
    "GET /waggle/v1/runs/run_1/governed-evidence",
    "GET /waggle/v1/runs/run_1/tool-calls",
    "GET /waggle/v1/runs/run_1/tool-calls/tool_1",
    "GET /waggle/v1/runs/run_1/tool-calls/tool_1/output",
    "GET /waggle/v1/dev/runs/run_1/tool-calls/tool_1/raw-output",
    "GET /waggle/v1/runs/run_1/diffs/diff_1",
    "GET /waggle/v1/runs/run_1/diffs/diff_1/files/src%2Fa.ts",
    "POST /waggle/v1/runs/run_1/execute",
    "POST /waggle/v1/runs/run_1/confirm",
    "GET /waggle/v1/confirmations/proposal_1",
    "POST /waggle/v1/confirmations/proposal_1/decide",
    "POST /waggle/v1/explain/tool-call",
  ]);
  assert.equal(new URL(calls[12].url).search, "");
  assert.ok(calls.some((call) => new URL(call.url).pathname === "/waggle/v1/projects/project_sample_1/sessions" && new URL(call.url).search === "?includeArchived=true"));
  const directProjectRunBody = JSON.parse(calls.find((call) => new URL(call.url).pathname === "/waggle/v1/runs").body);
  assert.equal(directProjectRunBody.projectId, "project_sample_1");
  assert.equal("workspaceId" in directProjectRunBody, false);
  assert.equal("workspaceViewId" in directProjectRunBody, false);
  const sessionRunBody = JSON.parse(calls.find((call) => new URL(call.url).pathname === "/waggle/v1/sessions/session_1/runs").body);
  assert.equal(sessionRunBody.agentPackageId, "sample.assistant");
  assert.equal(sessionRunBody.agentId, "default");
  assert.deepEqual(sessionRunBody.model, { providerId: "zai", model: "glm-5.1", credentialRef: { kind: "env", ref: "ZAI_API_KEY" } });
  assert.equal("apiKey" in sessionRunBody.model, false);
  assert.equal(client.runs.eventStreamPath("run_1", { fromSequence: 7, eventName: "typed", visibility: "developer" }), "/waggle/v1/runs/run_1/events:stream?fromSequence=7&visibility=developer&eventName=typed");
});

test("SDK runs.events exposes an AsyncIterable over canonical RunEvent envelopes", async () => {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET" });
    return jsonResponse({
      events: [
        runEvent({ id: "evt_2", sequence: 2, type: "message.completed" }),
        runEvent({ id: "evt_duplicate_sequence", sequence: 2, type: "message.completed" }),
        { unexpected: true },
        runEvent({ id: "evt_1", sequence: 1, type: "run.created" }),
      ]
    }, 200);
  };
  const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });

  const events = [];
  for await (const event of client.runs.events("run_1")) events.push(event);

  assert.equal(calls.length, 1);
  assert.equal(new URL(calls[0].url).pathname, "/waggle/v1/runs/run_1/events");
  assert.deepEqual(events.map((event) => event.type), ["run.created", "message.completed", "unknown"]);
  assert.equal(events[0].sequence, 1);
  assert.equal(events[1].sequence, 2);
  assert.deepEqual(events[2], { type: "unknown", raw: { unexpected: true } });
});

test("SDK runs.events supports afterSequence resume filtering", async () => {
  const fetch = async () => jsonResponse({
    events: [
      runEvent({ id: "evt_1", sequence: 1, type: "run.created" }),
      runEvent({ id: "evt_2", sequence: 2, type: "message.completed" }),
      runEvent({ id: "evt_3", sequence: 3, type: "run.succeeded" }),
    ]
  }, 200);
  const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });

  const events = [];
  for await (const event of client.runs.events("run_1", { afterSequence: 1 })) events.push(event);

  assert.deepEqual(events.map((event) => event.sequence), [2, 3]);
});

test("SDK runs.events sends timeline replay filter options", async () => {
  const calls = [];
  const fetch = async (url, init = {}) => {
    calls.push({ url: String(url), method: init.method ?? "GET" });
    return jsonResponse({ events: [runEvent({ id: "evt_8", sequence: 8, type: "tool.call.completed", visibility: "developer" })] }, 200);
  };
  const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });

  const events = [];
  for await (const event of client.runs.events("run_1", { fromSequence: 7, limit: 20, includeDeveloperEvents: true })) events.push(event);

  assert.deepEqual(events.map((event) => event.sequence), [8]);
  assert.equal(new URL(calls[0].url).search, "?fromSequence=7&limit=20&includeDeveloperEvents=true");
});

test("SDK transport maps API status and protocol errors to typed errors", async () => {
  const cases = [
    { status: 400, body: { error: "invalid_request" }, expected: WaggleValidationError },
    { status: 401, body: { error: "unauthenticated" }, expected: WaggleAuthenticationError },
    { status: 403, body: { error: "permission_denied" }, expected: WagglePermissionDeniedError },
    { status: 403, body: { error: "boundary_expired" }, expected: WaggleBoundaryExpiredError },
    { status: 404, body: { error: "run_not_found" }, expected: WaggleNotFoundError },
    { status: 409, body: { error: "idempotency_conflict" }, expected: WaggleConflictError },
    { status: 429, body: { error: "rate_limited" }, expected: WaggleRateLimitError },
    { status: 502, body: { error: "tool_provider_unavailable" }, expected: WaggleToolProviderError },
    { status: 503, body: { error: "runtime_unavailable" }, expected: WaggleAPIError },
  ];

  for (const item of cases) {
    const fetch = async () => jsonResponse(item.body, item.status);
    const client = createWaggleClient({ baseUrl: "https://waggle.test", fetch, maxRetries: 0 });

    await assert.rejects(() => client.health.get(), (error) => {
      assert.ok(error instanceof item.expected, `expected ${item.expected.name} for ${item.status}`);
      if (error instanceof WaggleAPIError) {
        assert.equal(error.status, item.status);
        assert.equal(error.code, item.body.error);
        assert.deepEqual(error.responseBody, item.body);
      }
      return true;
    });
  }
});

test("SDK transport times out and surfaces explicit aborts as connection errors", async () => {
  const timeoutFetch = async (_url, init = {}) => {
    await new Promise((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(init.signal.reason), { once: true });
    });
  };
  const timeoutClient = createWaggleClient({ baseUrl: "https://waggle.test", fetch: timeoutFetch, timeout: 5, maxRetries: 0 });
  await assert.rejects(() => timeoutClient.health.get(), WaggleAPIConnectionTimeoutError);

  const controller = new AbortController();
  let abortCalls = 0;
  const abortFetch = async (_url, init = {}) => {
    abortCalls += 1;
    await new Promise((_resolve, reject) => {
      init.signal?.addEventListener("abort", () => reject(init.signal.reason), { once: true });
      controller.abort(new Error("user aborted"));
    });
  };
  const abortClient = createWaggleClient({ baseUrl: "https://waggle.test", fetch: abortFetch, signal: controller.signal, maxRetries: 2, retryDelayMs: 0 });
  await assert.rejects(() => abortClient.health.get(), WaggleAPIConnectionError);
  assert.equal(abortCalls, 1);
});

test("SDK transport retries only retry-safe requests", async () => {
  let getCalls = 0;
  const retryingGetFetch = async () => {
    getCalls += 1;
    if (getCalls === 1) return jsonResponse({ error: "runtime_unavailable" }, 503);
    return jsonResponse({ ok: true }, 200);
  };
  const getClient = createWaggleClient({ baseUrl: "https://waggle.test", fetch: retryingGetFetch, maxRetries: 1, retryDelayMs: 0 });
  assert.deepEqual(await getClient.health.get(), { ok: true });
  assert.equal(getCalls, 2);

  let postCalls = 0;
  const nonIdempotentPostFetch = async () => {
    postCalls += 1;
    return jsonResponse({ error: "runtime_unavailable" }, 503);
  };
  const postClient = createWaggleClient({ baseUrl: "https://waggle.test", fetch: nonIdempotentPostFetch, maxRetries: 2, retryDelayMs: 0 });
  await assert.rejects(() => postClient.explain.toolCall({ runId: "run_1", toolName: "sample.resources.search" }), WaggleAPIError);
  assert.equal(postCalls, 1);

  let idempotentPostCalls = 0;
  const idempotentPostFetch = async () => {
    idempotentPostCalls += 1;
    if (idempotentPostCalls === 1) return jsonResponse({ error: "idempotency_conflict" }, 409);
    return jsonResponse({ ok: true }, 200);
  };
  const idempotentPostClient = createWaggleClient({ baseUrl: "https://waggle.test", fetch: idempotentPostFetch, maxRetries: 1, retryDelayMs: 0 });
  assert.deepEqual(await idempotentPostClient.explain.toolCall({ runId: "run_1", toolName: "sample.resources.search", idempotencyKey: "idem_1" }), { ok: true });
  assert.equal(idempotentPostCalls, 2);
});

function jsonResponse(body, status) {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

function runEvent(overrides = {}) {
  return {
    id: overrides.id ?? "evt_1",
    runId: overrides.runId ?? "run_1",
    sessionId: overrides.sessionId ?? "session_1",
    sequence: overrides.sequence ?? 1,
    type: overrides.type ?? "run.created",
    timestamp: overrides.timestamp ?? "2026-05-31T00:00:00.000Z",
    payload: overrides.payload ?? {},
    visibility: overrides.visibility ?? "product",
  };
}

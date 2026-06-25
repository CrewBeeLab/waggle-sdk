import test from "node:test";
import assert from "node:assert/strict";

import {
  validateAgentPackageManifest,
  validateCreateProjectRequest,
  validateCreateProjectRunRequest,
  validateNoDeprecatedBoundaryTerms,
  validateNoForbiddenAgentPackagePatterns,
  validateNoForbiddenToolPatterns,
  validateProductIntegrationManifest,
  validateRunEvent,
  validateRunPermissionBoundaryView,
  validateToolDefinition,
} from "../../dist/validators/index.js";

test("manifest validators enforce semantic contract preflight", () => {
  assert.equal(validateProductIntegrationManifest(validProductIntegration()).ok, true);
  assert.equal(validateAgentPackageManifest(validAgentPackage()).ok, true);
  assert.equal(validateAgentPackageManifest(validDocumentStyleAgentPackage()).ok, true);
  assert.equal(validateToolDefinition(validToolDefinition()).ok, true);
  assert.equal(validateCreateProjectRequest(validProjectRequest()).ok, true);
  assert.equal(validateCreateProjectRunRequest(validProjectRunRequest()).ok, true);
  assert.equal(validateCreateProjectRunRequest({ ...validProjectRunRequest(), agentPackageId: undefined, agentId: "default" }).ok, true);
  assert.equal(validateRunEvent(validRunEvent()).ok, true);
  assert.equal(validateRunPermissionBoundaryView(validRunPermissionBoundary()).ok, true);
});

test("RunEvent validator enforces the public event envelope", () => {
  const report = validateRunEvent({ type: "run.created", runId: "run_1" });
  assert.equal(report.ok, false);
  assert.ok(report.diagnostics.some((diagnostic) => diagnostic.code === "WAGGLE_EVENT_SESSION_ID"));
  assert.ok(report.diagnostics.some((diagnostic) => diagnostic.code === "WAGGLE_EVENT_SEQUENCE"));
});

test("Project-first run validator blocks internal Workspace identifiers", () => {
  const report = validateCreateProjectRunRequest({ ...validProjectRunRequest(), workspaceId: "workspace_internal_1" });
  assert.equal(report.ok, false);
  assert.ok(report.diagnostics.some((diagnostic) => diagnostic.code === "WAGGLE_PROJECT_RUN_INTERNAL_WORKSPACE_ID"));
});

test("Project validator accepts typeless filesystem config and rejects Project type/source fields", () => {
  assert.equal(validateCreateProjectRequest({ displayName: "repo", templateId: "desktop-default", filesystem: { driver: "process_local", placement: "desktop_local", rootRef: "/repo" } }).ok, true);
  assert.equal(validateCreateProjectRequest({ displayName: "repo", templateId: "desktop-default", filesystem: { driver: "host_local", rootRef: "/repo" } }).ok, true);
  const typeReport = validateCreateProjectRequest({ displayName: "repo", kind: "coding_project", source: { type: "local_fs", rootPath: "/repo" } });
  assert.equal(typeReport.ok, false);
  assert.ok(typeReport.diagnostics.some((diagnostic) => diagnostic.code === "WAGGLE_PROJECT_TYPELESS"));
  const report = validateCreateProjectRequest({ displayName: "repo", defaultWorkspaceId: "workspace_internal_1" });
  assert.equal(report.ok, false);
  assert.ok(report.diagnostics.some((diagnostic) => diagnostic.code === "WAGGLE_PROJECT_INTERNAL_WORKSPACE_ID"));
});

test("regression validators block deprecated or forbidden public patterns", () => {
  assert.equal(validateNoDeprecatedBoundaryTerms("CapabilityToken").ok, false);
  assert.equal(validateNoForbiddenAgentPackagePatterns("allowedAgents: []").ok, false);
  assert.equal(validateNoForbiddenAgentPackagePatterns("agentId: default").ok, true);
  assert.equal(validateNoForbiddenAgentPackagePatterns("entrypointId: default").ok, false);
  assert.equal(validateNoForbiddenToolPatterns("execute_anything").ok, false);
  assert.equal(validateNoForbiddenToolPatterns("http.fetch_any").ok, false);
  assert.equal(validateNoForbiddenToolPatterns("arbitrary URL fetch").ok, false);
});

test("manifest validators enforce Waggle product boundaries", () => {
  assert.equal(validateProductIntegrationManifest({ ...validProductIntegration(), dataBoundary: { ...validProductIntegration().dataBoundary, waggleMayStoreBusinessObjects: true } }).ok, false);
  assert.equal(validateAgentPackageManifest({ ...validAgentPackage(), mode: "unsafe" }).ok, false);
  assert.equal(validateAgentPackageManifest({ ...validAgentPackage(), toolManifest: undefined }).ok, false);
  assert.equal(validateAgentPackageManifest({ ...validAgentPackage(), memoryScope: undefined }).ok, false);
  assert.equal(validateAgentPackageManifest({ ...validAgentPackage(), traceEvents: undefined }).ok, false);
  assert.equal(validateToolDefinition({ ...validToolDefinition(), directBusinessWrite: true }).ok, false);
  assert.equal(validateToolDefinition({ ...validToolDefinition(), toolProxyRequired: false }).ok, false);
});

function validProductIntegration() {
  return {
    productId: "sample-product",
    displayName: "Sample Product",
    toolProvider: { allowedToolNamespaces: ["sample."], auth: "service_token", timeoutMs: 5000, retryPolicy: { maxAttempts: 1 } },
    callback: { protocol: "webhook", auth: "hmac" },
    contextProvider: { acceptedContextKeys: ["productView"], maxContextBytes: 65536, redactionPolicy: "redacted_summary" },
    confirmationBridge: { type: "product_owned", requiredForEffects: ["write", "destructive"] },
    dataBoundary: {
      businessDatabaseOwner: "product_backend",
      finalBusinessWriteOwner: "product_backend",
      productCredentialVisibility: "tool_proxy_only",
      waggleMayStoreBusinessObjects: false,
      waggleMayStoreSummaries: true,
      waggleMayStoreTracePayloads: "redacted",
    },
  };
}

function validAgentPackage() {
  return {
    kind: "AgentPackage",
    packageId: "sample.assistant",
    id: "sample.assistant",
    displayName: "Sample Assistant",
    version: "0.7.0",
    productId: "sample-product",
    defaultAgentId: "default",
    agents: [{ agentId: "default", displayName: "Sample Assistant", role: "assistant", runnable: { fromRunRequest: true, default: true }, policyOverlay: { allowedTools: ["sample.read", "sample.propose"] } }],
    runtime: { preferredAdapter: "pi-core", supportedAdapters: ["pi-core"] },
    profile: { mission: "Demonstrate a focused governed AgentPackage." },
    toolManifest: { allowedTools: ["sample.read", "sample.propose"] },
    policy: {
      defaultDecision: "deny",
      noSelfModification: true,
      requiresUserConfirmationForBusinessWrites: true,
      longTermMemoryWrites: "proposal_only",
    },
    memoryScope: { runScratch: true, sessionWindow: true, longTermUserMemory: "proposal_only" },
    traceEvents: ["run.created", "run.permission_boundary_compiled", "tool.call.completed"],
    evals: ["happy-path", "ambiguous-request", "unsafe-request"],
  };
}

function validDocumentStyleAgentPackage() {
  return {
    packageId: "sample.docs-assistant",
    displayName: "Sample Docs Assistant",
    version: "0.7.0",
    productIntegrationId: "sample-product",
    packageKind: "agent",
    defaultAgentId: "docs-assistant",
    agents: [{ agentId: "docs-assistant", displayName: "Docs Assistant", role: "assistant", runnable: { fromRunRequest: true, default: true }, policyOverlay: { allowedTools: ["sample.read"] } }],
    runtime: { adapter: "pi-core", workerProfile: "product_api", isolationProfile: "product_api" },
    profile: { name: "Docs Assistant", mission: "Answer product questions.", instructions: ["Use declared tools only."] },
    tools: [{ name: "sample.read" }],
    permissions: { defaultToolDecision: "deny", rules: [] },
    context: { requiredProductContext: ["currentView"] },
    session: { sessionStrategy: "product_session_bound" },
    environment: { environmentType: "product_api" },
    outputContract: { schemaRef: "sample.output", finalResponsePolicy: "message" },
    events: { emitProgress: true, emitToolCalls: true, emitArtifacts: true, emitPermissionDecisions: true },
    evals: ["happy-path"],
  };
}

function validToolDefinition() {
  return {
    name: "sample.propose",
    description: "Create a product-owned proposal.",
    inputSchema: {},
    outputSchema: {},
    requiredScope: "sample:propose",
    riskLevel: "medium",
    confirmationRequired: false,
    resourceScopes: ["workspace"],
    implementationEndpoint: "product-tool-provider.sample.propose",
    auditPolicy: "summary",
    timeoutMs: 5000,
    retryPolicy: { maxAttempts: 1 },
    effect: "propose",
    directBusinessWrite: false,
    toolProxyRequired: true,
    productCredentialPolicy: "tool_proxy_injected",
  };
}

function validProjectRunRequest() {
  return {
    projectId: "project_sample_1",
    agentPackageId: "sample.assistant",
    actorRef: "user:sample",
    input: { message: "Run the sample assistant" },
    idempotencyKey: "idem_project_run_1",
  };
}

function validProjectRequest() {
  return {
    displayName: "Sample Project",
    externalRef: "sample:project",
    external: { provider: "sample", externalRef: "sample:project" },
    templateId: "product-provider-default",
    policy: { memorySharing: "within_project" },
  };
}

function validRunEvent() {
  return {
    id: "evt_1",
    runId: "run_1",
    sessionId: "session_1",
    sequence: 1,
    type: "run.created",
    timestamp: "2026-05-31T00:00:00.000Z",
    payload: {},
    visibility: "product",
  };
}

function validRunPermissionBoundary() {
  return {
    kind: "RunPermissionBoundary",
    boundaryId: "rpb_1",
    runId: "run_1",
    sessionId: "session_1",
    packageId: "sample.assistant",
    productId: "sample-product",
    workspaceId: "workspace_1",
    actorUserId: "user_1",
    packageVersion: "0.7.0",
    environmentRef: "env_1",
    allowedTools: ["sample.read"],
    askTools: [],
    deniedTools: [],
    confirmationRules: [],
    sandboxRules: [],
    auditRequired: true,
    policyHash: "sha256:policy",
    compiledAt: "2026-05-31T00:00:00.000Z",
    expiresAt: "2026-05-31T00:15:00.000Z",
  };
}

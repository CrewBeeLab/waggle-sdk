import test from "node:test";
import assert from "node:assert/strict";

import {
  validateAgentPackageManifest,
  validateNoDeprecatedBoundaryTerms,
  validateNoForbiddenAgentPackagePatterns,
  validateNoForbiddenToolPatterns,
  validateProductIntegrationManifest,
  validateToolDefinition,
} from "../../dist/validators/index.js";

test("manifest validators enforce semantic contract preflight", () => {
  assert.equal(validateProductIntegrationManifest(validProductIntegration()).ok, true);
  assert.equal(validateAgentPackageManifest(validAgentPackage()).ok, true);
  assert.equal(validateToolDefinition(validToolDefinition()).ok, true);
});

test("regression validators block deprecated or forbidden public patterns", () => {
  assert.equal(validateNoDeprecatedBoundaryTerms("CapabilityToken").ok, false);
  assert.equal(validateNoForbiddenAgentPackagePatterns("allowedAgents: []").ok, false);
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

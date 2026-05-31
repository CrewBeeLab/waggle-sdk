import { createWaggleClient, type WaggleClient, type WaggleClientOptions } from "../client/index.js";
import type { AgentPackageManifest, ProductIntegrationManifest, RunEvent, ToolDefinition } from "../contracts/index.js";
import { validateAgentPackageManifest, validateProductIntegrationManifest, validateToolDefinition, type ValidationReport } from "../validators/index.js";
import { createToolProvider, type ToolDefinition as ProviderToolDefinition } from "../tool-provider/index.js";

export const fixtures = {
  compatibility: {
    waggleVersion: "0.7.0",
    apiVersion: "waggle.v1",
    protocolVersion: "waggle.v1alpha7",
    recommendedSdk: "^0.7.0",
  },
  minimalProductApi(): ProductIntegrationManifest {
    return {
      productId: "sample-product",
      displayName: "Sample Product",
      toolProvider: {
        protocol: "http",
        auth: "service_token",
        allowedToolNamespaces: ["sample"],
        timeoutMs: 5000,
        retryPolicy: { maxAttempts: 1 },
        redactionPolicy: "redacted_summary",
      },
      callback: { protocol: "webhook", auth: "hmac", eventTypes: ["run.created", "run.completed"] },
      contextProvider: { acceptedContextKeys: ["currentView"], maxContextBytes: 65536, redactionPolicy: "redacted_summary" },
      confirmationBridge: { type: "product_owned", requiredForEffects: ["write", "destructive"], resumeRunAfterConfirmation: true },
      dataBoundary: {
        businessDatabaseOwner: "product_backend",
        finalBusinessWriteOwner: "product_backend",
        productCredentialVisibility: "tool_proxy_only",
        waggleMayStoreBusinessObjects: false,
        waggleMayStoreSummaries: true,
        waggleMayStoreTracePayloads: "redacted",
        piiPolicy: "redact",
      },
    };
  },
  minimalAgentPackage(): AgentPackageManifest {
    return {
      packageId: "sample.assistant",
      displayName: "Sample Assistant",
      version: "0.7.0",
      productIntegrationId: "sample-product",
      packageKind: "agent",
      runtime: { adapter: "pi-core", workerProfile: "product_api", isolationProfile: "product_api" },
      profile: { mission: "Answer product questions inside a governed boundary.", instructions: ["Use only declared tools."] },
      tools: [{ name: "sample.resources.search" }],
      permissions: { defaultToolDecision: "deny", rules: [] },
      context: { requiredProductContext: ["currentView"] },
      session: { sessionStrategy: "product_session_bound" },
      environment: { environmentType: "product_api" },
      outputContract: { schemaRef: "sample.output", finalResponsePolicy: "message" },
      events: { emitProgress: true, emitToolCalls: true, emitArtifacts: true, emitPermissionDecisions: true },
      evals: ["happy-path"],
    };
  },
  minimalToolDefinition(): ToolDefinition {
    return {
      name: "sample.resources.search",
      version: "1.0.0",
      namespace: "sample",
      description: "Search sample resources through Tool Proxy.",
      inputSchema: {},
      outputSchema: {},
      implementationType: "product_api",
      requiredScope: "sample:read",
      riskLevel: "low",
      confirmationRequired: false,
      resourceScopes: ["workspace"],
      implementationEndpoint: "product-tool-provider.sample.resources.search",
      auditPolicy: "summary",
      timeoutMs: 5000,
      retryPolicy: { maxAttempts: 1 },
      effect: "read",
      directBusinessWrite: false,
      idempotencyRequired: false,
      toolProxyRequired: true,
      productCredentialPolicy: "tool_proxy_injected",
    };
  },
  runEvent(overrides: Partial<RunEvent> = {}): RunEvent {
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
  },
} as const;

export function createMockWaggleClient(responses: Record<string, unknown> = {}): WaggleClient {
  const fetchImpl: WaggleClientOptions["fetch"] = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const method = init?.method ?? "GET";
    const key = `${method} ${new URL(url).pathname}`;
    const body = JSON.stringify(responses[key] ?? {});
    return new Response(body, { status: 200, headers: { "content-type": "application/json" } });
  };
  return createWaggleClient({ baseUrl: "https://waggle.test", fetch: fetchImpl, auth: { type: "none" } });
}

export function expectValidManifest(manifest: ProductIntegrationManifest | AgentPackageManifest | ToolDefinition): ValidationReport {
  const report = selectManifestValidator(manifest);
  if (!report.ok) throw new Error(`Expected valid Waggle manifest: ${report.diagnostics.map((diagnostic) => diagnostic.code).join(", ")}`);
  return report;
}

export function expectToolProviderContract(tools: readonly ProviderToolDefinition[]): void {
  const provider = createToolProvider(tools, { serviceToken: "test-token" });
  for (const tool of tools) {
    if (provider.getTool(tool.name) !== tool) throw new Error(`ToolProvider did not register ${tool.name}`);
  }
  if (!provider.verifyRequest(new Headers({ authorization: "Bearer test-token" }))) throw new Error("ToolProvider service-token verification failed.");
}

function selectManifestValidator(manifest: ProductIntegrationManifest | AgentPackageManifest | ToolDefinition): ValidationReport {
  if ("productId" in manifest && "toolProvider" in manifest) return validateProductIntegrationManifest(manifest);
  if ("packageId" in manifest && "runtime" in manifest) return validateAgentPackageManifest(manifest);
  return validateToolDefinition(manifest);
}

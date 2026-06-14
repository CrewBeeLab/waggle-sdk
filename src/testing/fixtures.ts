import type { AgentPackageManifest, CreateProjectRunRequest, ProductIntegrationManifest, RunEvent, ToolDefinition } from "../contracts/index.js";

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
      defaultAgentId: "default",
      agents: [{ agentId: "default", displayName: "Sample Assistant", role: "assistant", runnable: { fromRunRequest: true, default: true }, policyOverlay: { allowedTools: ["sample.resources.search"] } }],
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
  projectRun(overrides: Partial<CreateProjectRunRequest> = {}): CreateProjectRunRequest {
    return {
      projectId: overrides.projectId ?? "project_sample_1",
      agentPackageId: overrides.agentPackageId ?? "sample.assistant",
      actorRef: overrides.actorRef ?? "user:sample",
      input: overrides.input ?? { message: "Run the sample assistant" },
      idempotencyKey: overrides.idempotencyKey ?? "idem_sample_project_run_1",
      ...(overrides.contextRefs === undefined ? {} : { contextRefs: overrides.contextRefs }),
      ...(overrides.requestedPermissions === undefined ? {} : { requestedPermissions: overrides.requestedPermissions }),
      ...(overrides.callback === undefined ? {} : { callback: overrides.callback }),
      ...(overrides.external === undefined ? {} : { external: overrides.external }),
    };
  },
} as const;

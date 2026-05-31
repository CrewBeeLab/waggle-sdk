export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export interface PackageRef {
  id: string;
  version: string;
}

export interface RunEvent {
  id: string;
  runId: string;
  sessionId: string;
  sequence: number;
  type: string;
  timestamp: string;
  payload: JsonObject;
  visibility: "product" | "dev_console" | "internal";
}

export interface BusinessEffectProposal {
  id: string;
  runId: string;
  productId: string;
  workspaceId: string;
  kind: "business_effect_proposal";
  summary: string;
  actions: readonly JsonObject[];
  requiresConfirmation: true;
  editable: boolean;
  riskLevel: "low" | "medium" | "high" | "critical";
  sourceRefs: readonly JsonObject[];
  createdAt: string;
}

export type RuntimeAdapterId = "pi-core" | "pi-coding-sdk" | "openai-agents" | "opencode" | "openclaw" | "codex" | "claude-code" | "mock" | "custom";
export type ExecutionEnvironmentType = "product_api" | "project_workspace" | "native_harness" | "sandbox" | "eval";
export type ToolEffect = "read" | "propose" | "draft" | "event" | "write" | "destructive" | "system";
export type RiskLevel = "low" | "medium" | "high" | "critical" | "system";

export interface ProductIntegrationManifest {
  productId: string;
  displayName: string;
  toolProvider: {
    protocol?: "http" | "grpc" | "mcp_adapter" | "internal";
    baseUrl?: string;
    auth: "hmac" | "mTLS" | "service_token" | "none";
    allowedToolNamespaces: readonly string[];
    timeoutMs: number;
    retryPolicy: JsonObject;
    redactionPolicy?: string;
  };
  callback: {
    protocol: "webhook" | "sse" | "polling" | "none";
    url?: string;
    auth: "hmac" | "mTLS" | "none";
    eventTypes?: readonly string[];
  };
  contextProvider: {
    endpoint?: string;
    acceptedContextKeys: readonly string[];
    maxContextBytes: number;
    redactionPolicy: string;
  };
  confirmationBridge: {
    type: "product_owned";
    requiredForEffects: readonly string[];
    resumeRunAfterConfirmation?: boolean;
  };
  dataBoundary: {
    businessDatabaseOwner: "product_backend";
    finalBusinessWriteOwner: "product_backend";
    productCredentialVisibility: "tool_proxy_only";
    waggleMayStoreBusinessObjects: false;
    waggleMayStoreSummaries: boolean;
    waggleMayStoreTracePayloads: "none" | "redacted" | "summary";
    piiPolicy?: "none" | "redact" | "hash" | "product_owned";
  };
}

export interface AgentPackageManifest {
  kind: "AgentPackage";
  packageId: string;
  id: string;
  displayName: string;
  version: string;
  productId: string;
  productIntegrationId?: string;
  packageKind?: "agent" | "team" | "flow";
  runtime: {
    preferredAdapter: RuntimeAdapterId;
    supportedAdapters: readonly RuntimeAdapterId[];
  };
  profile: {
    role?: string;
    name?: string;
    mission: string;
    instructions?: readonly string[];
    nonGoals?: readonly string[];
    completionGate?: readonly string[];
  };
  toolManifest: { allowedTools: readonly string[] };
  tools?: readonly JsonObject[];
  policy: {
    defaultDecision: "deny";
    deniedTools?: readonly string[];
    noSelfModification: true;
    requiresUserConfirmationForBusinessWrites: true;
    longTermMemoryWrites: "proposal_only";
    rules?: readonly JsonObject[];
  };
  memoryScope: JsonObject;
  context?: JsonObject;
  session?: JsonObject;
  environment?: { type?: ExecutionEnvironmentType; environmentType?: ExecutionEnvironmentType; sandboxProfileRef?: string; requiredCapabilities?: readonly string[] };
  outputContract?: { schemaRef: string; finalResponsePolicy: "message" | "artifact" | "business_effect_proposal" | "mixed" };
  traceEvents: readonly string[];
  evals: readonly string[];
}

export interface ToolDefinition {
  name: string;
  version?: string;
  namespace?: string;
  description: string;
  inputSchema: JsonObject;
  outputSchema: JsonObject;
  implementationType?: "product_api" | "waggle_builtin" | "external_adapter" | "native_harness";
  requiredScope: string;
  riskLevel: RiskLevel;
  confirmationRequired: boolean;
  resourceScopes: readonly string[];
  implementationEndpoint: string;
  auditPolicy: string;
  timeoutMs: number;
  retryPolicy: JsonObject;
  effect: ToolEffect;
  directBusinessWrite: false;
  idempotencyRequired?: boolean;
  toolProxyRequired: true;
  productCredentialPolicy?: "tool_proxy_injected" | "none";
}

export interface RunPermissionBoundaryView {
  id: string;
  runId: string;
  sessionId: string;
  productId: string;
  workspaceId: string;
  actorUserId: string;
  packageRef: PackageRef;
  environmentRef: string;
  allowedTools: readonly JsonObject[];
  askTools: readonly JsonObject[];
  deniedTools: readonly JsonObject[];
  confirmationRules: readonly JsonObject[];
  sandboxRules: readonly JsonObject[];
  auditRequirements: readonly JsonObject[];
  expiresAt: string;
  status: "active" | "expired" | "revoked";
}

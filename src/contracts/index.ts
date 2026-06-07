export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export interface PackageRef {
  id: string;
  version: string;
}

export type AgentSessionStatus = "active" | "idle" | "closed" | "archived";

export interface ModelCredentialRef {
  kind: "env" | "secret_store" | "product_integration";
  ref: string;
  productId?: string;
}

export interface ModelSelection {
  providerId: string;
  model: string;
  baseUrl?: string;
  credentialRef?: ModelCredentialRef;
  thinkingLevel?: "off" | "minimal" | "low" | "medium" | "high" | "xhigh";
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

export type AgentRunStatus =
  | "created"
  | "project_resolved"
  | "workspace_resolved"
  | "session_resolved"
  | "package_loaded"
  | "permission_boundary_compiled"
  | "workspace_view_created"
  | "context_packed"
  | "worker_scheduled"
  | "running"
  | "waiting_for_tool"
  | "waiting_for_confirmation"
  | "succeeded"
  | "failed"
  | "cancelled"
  | "expired";

export interface RunTraceEvent {
  id: string;
  runId: string;
  sequence: number;
  timestamp: string;
  type: string;
  actor: "system" | "runtime" | "model" | "agent" | "tool" | "permission_guard" | "product";
  payload: JsonObject;
  redactionLevel: "none" | "partial" | "full";
}

export interface AuditRecord {
  id: string;
  runId: string;
  sessionId: string;
  productId: string;
  workspaceId: string;
  actorUserId: string;
  packageRef: PackageRef;
  runPermissionBoundaryId: string;
  action: string;
  target?: string;
  decision?: "allow" | "ask" | "deny";
  confirmationId?: string;
  createdAt: string;
}

export interface ConfirmationResult {
  proposalId: string;
  decision: "confirmed" | "rejected" | "edited" | "expired";
  confirmedBy: string;
  productExecution?: {
    status: "executed" | "skipped" | "failed";
    businessEffectIds: readonly string[];
  };
  metadata?: JsonObject;
}

export interface ClientBootstrapResponse {
  server: {
    version: string;
    apiVersion: string;
    protocolVersion: string;
  };
  capabilities: {
    eventStream: "sse" | "polling" | "none" | string;
    pollingEvents?: boolean;
    confirmation: boolean;
    projects: boolean;
    projectFirstRuns?: boolean;
    permissionExplain?: boolean;
    trace?: boolean;
    audit?: boolean;
    desktopSidecar?: boolean;
    workerPool?: boolean;
    sandbox?: boolean;
  };
  defaults?: JsonObject;
}

export interface ClientCompatibilityResponse {
  compatibility: JsonObject;
  storage?: JsonObject;
  runtime?: JsonObject;
  streaming?: JsonObject;
  warnings?: readonly string[];
}

export interface RunEventsResponse {
  events: readonly unknown[];
}

export interface RunConfirmationsResponse {
  confirmations: readonly JsonObject[];
}

export interface RunPermissionsResponse {
  runPermissionBoundary?: RunPermissionBoundaryView;
  permissionDecisions: readonly JsonObject[];
}

export interface ConfirmationDecisionRequest {
  decision: "approve" | "deny" | "confirmed" | "rejected" | "edited" | "expired";
  confirmedBy?: string;
  decidedBy?: string;
  reason?: string;
  metadata?: JsonObject;
}

export interface CallbackDeliveriesResponse {
  deliveries: readonly JsonObject[];
  outbox: readonly JsonObject[];
}

export interface CallbackDeliveryResult {
  deliveryId?: string;
  status: "none" | "pending" | "delivering" | "delivered" | "failed" | "dead_letter";
  attempts?: number;
  outboxEventId?: string;
  lastError?: string;
}

export type RuntimeAdapterId = "pi-core" | "pi-coding-sdk" | "openai-agents" | "opencode" | "openclaw" | "codex" | "claude-code" | "mock" | "custom";
export type ExecutionEnvironmentType = "product_api" | "project_workspace" | "native_harness" | "sandbox" | "eval";
export type ToolEffect = "read" | "propose" | "draft" | "event" | "write" | "destructive" | "system";
export type RiskLevel = "low" | "medium" | "high" | "critical" | "system";
export type ProjectKind = "coding_project" | "managed_project" | "document_project" | "case_project" | "generic_project";
export type ProjectStatus = "active" | "archived" | "deleted";

export interface ProjectExternalRef {
  provider: string;
  tenantRef?: string;
  projectRef?: string;
  externalRef: string;
}

export type ProjectSource =
  | { type: "local_fs"; rootPath: string }
  | { type: "object_store"; rootUri: string }
  | { type: "product_api"; rootUri: string }
  | { type: "managed" };

export interface PublicProjectView {
  projectId: string;
  displayName: string;
  kind: ProjectKind;
  status: ProjectStatus;
  external?: ProjectExternalRef;
  source?: ProjectSource;
  createdAt: string;
  updatedAt: string;
}

export interface ProjectArtifactView {
  artifactId: string;
  projectId: string;
  runId: string;
  toolCallId: string;
  path: string;
  packageRef?: PackageRef;
  contentHash?: string;
  createdAt: string;
}

export interface ProjectArtifactsResponse {
  projectId: string;
  artifacts: readonly ProjectArtifactView[];
}

export interface ListProjectsResponse {
  projects: readonly PublicProjectView[];
}

export interface ListProjectsRequest {
  source?: ProjectSource;
}

export interface ProjectResponse {
  project: PublicProjectView;
}

export interface CreateProjectRequest {
  displayName: string;
  kind?: ProjectKind;
  externalRef?: string;
  external?: Partial<ProjectExternalRef>;
  source?: ProjectSource;
  workspace?: {
    source?: ProjectSource;
  };
  policy?: JsonObject;
}

export interface PublicProjectSessionView {
  sessionId: string;
  id: string;
  projectId?: string;
  actorUserId: string;
  packageRef: PackageRef;
  status: AgentSessionStatus;
  environmentId: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  metadata?: JsonObject;
}

export interface ProjectSessionsResponse {
  projectId: string;
  sessions: readonly PublicProjectSessionView[];
}

export interface PatchProjectRequest {
  displayName?: string;
  status?: "active" | "archived";
  externalRef?: string;
  external?: Partial<ProjectExternalRef>;
  policy?: JsonObject;
}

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
  sdkCompatibility?: {
    minimumSdkVersion?: string;
    testedSdkVersions?: readonly string[];
  };
}

export interface AgentPackageBinding {
  readonly id: string;
  readonly projectId: string;
  readonly packageId: string;
  readonly versionRange?: string;
  readonly enabled: boolean;
  readonly defaultFor?: readonly string[];
  readonly policyOverride?: Partial<ProjectPolicyView>;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface CreateProjectAgentPackageBindingRequest {
  readonly packageId: string;
  readonly versionRange?: string;
  readonly enabled?: boolean;
  readonly defaultFor?: readonly string[];
  readonly policyOverride?: Partial<ProjectPolicyView>;
}

export interface ProjectAgentPackageBindingResponse {
  readonly projectId: string;
  readonly binding: AgentPackageBinding;
}

export interface ProjectPolicyView {
  readonly allowedAgentPackages?: readonly string[];
  readonly memorySharing?: "within_project" | "per_agent_package" | "disabled";
  readonly artifactSharing?: "within_project" | "per_agent_package";
  readonly defaultAccessMode?: "read_only" | "staged_write" | "read_write";
  readonly confirmation?: JsonObject;
  readonly capabilities?: JsonObject;
  readonly maxRunDurationSeconds?: number;
  readonly retention?: JsonObject;
}

export interface AgentPackageManifest {
  kind?: "AgentPackage";
  packageId: string;
  id?: string;
  displayName: string;
  version: string;
  productId?: string;
  productIntegrationId?: string;
  packageKind?: "agent" | "team" | "flow";
  runtime: {
    preferredAdapter?: RuntimeAdapterId;
    supportedAdapters?: readonly RuntimeAdapterId[];
    adapter?: RuntimeAdapterId;
    workerProfile?: "product_api" | "coding_workspace" | "native_harness" | "sandbox_job";
    isolationProfile?: "product_api" | "workspace" | "native_harness" | "sandboxed" | "eval";
    toolExecutionMode?: "sequential" | "parallel";
  };
  profile: {
    role?: string;
    name?: string;
    mission: string;
    instructions?: readonly string[];
    nonGoals?: readonly string[];
    completionGate?: readonly string[];
  };
  toolManifest?: { allowedTools: readonly string[] };
  tools?: readonly JsonObject[];
  permissions?: {
    defaultToolDecision: "allow" | "ask" | "deny";
    rules: readonly JsonObject[];
    confirmationPolicy?: JsonObject;
    sandboxPolicyRef?: string;
  };
  policy?: {
    defaultDecision: "deny";
    deniedTools?: readonly string[];
    noSelfModification: true;
    requiresUserConfirmationForBusinessWrites: true;
    longTermMemoryWrites: "proposal_only";
    rules?: readonly JsonObject[];
  };
  memoryScope?: JsonObject;
  context?: JsonObject;
  session?: JsonObject;
  environment?: { type?: ExecutionEnvironmentType; environmentType?: ExecutionEnvironmentType; sandboxProfileRef?: string; requiredCapabilities?: readonly string[] };
  outputContract?: { schemaRef: string; finalResponsePolicy: "message" | "artifact" | "business_effect_proposal" | "mixed" };
  events?: {
    emitProgress: boolean;
    emitToolCalls: boolean;
    emitArtifacts: boolean;
    emitPermissionDecisions: boolean;
  };
  traceEvents?: readonly string[];
  evals: readonly string[];
  examples?: readonly JsonObject[];
  sdkAuthoring?: {
    validatedBy?: "@crewbeelab/waggle-sdk";
    sdkVersion?: string;
    validationReportRef?: string;
  };
}

export interface AgentSessionRecord {
  id: string;
  productId: string;
  productSessionId: string;
  workspaceId: string;
  actorUserId: string;
  packageRef: PackageRef;
  status: "active" | "idle" | "closed" | "archived";
  environmentId: string;
  currentWorkerId?: string;
  createdAt: string;
  updatedAt: string;
  closedAt?: string;
  metadata?: JsonObject;
}

export interface AgentRunRecord {
  id: string;
  sessionId: string;
  projectId?: string;
  productId: string;
  actorUserId: string;
  packageRef: PackageRef;
  status: AgentRunStatus;
  inputRef: string;
  model?: ModelSelection;
  runPermissionBoundaryId?: string;
  workerId?: string;
  environmentId?: string;
  idempotencyKey?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt?: string;
  failure?: JsonObject;
  resultSummary?: JsonObject;
  metadata?: JsonObject;
}

export interface ExecutionEnvironmentRef {
  environmentId: string;
  type: ExecutionEnvironmentType;
  ownerSessionId: string;
  workspaceId: string;
  lifecycle: "ephemeral" | "session" | "workspace" | "persistent";
  metadata: JsonObject;
}

export interface AgentSessionWorld {
  session: AgentSessionRecord;
  context: JsonObject;
  environment: ExecutionEnvironmentRef;
  sandboxRefs: readonly JsonObject[];
  nativeRuntimeRefs: readonly JsonObject[];
  permissionState: JsonObject;
  availableTools: readonly ToolDefinition[];
  recentTraceRefs: readonly JsonObject[];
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
  kind: "RunPermissionBoundary";
  boundaryId: string;
  runId: string;
  sessionId: string;
  packageId: string;
  productId: string;
  workspaceId: string;
  actorUserId: string;
  packageVersion: string;
  environmentRef: string;
  allowedTools: readonly string[];
  askTools: readonly string[];
  deniedTools: readonly string[];
  confirmationRules: readonly JsonObject[];
  sandboxRules: readonly JsonObject[];
  auditRequired: boolean;
  policyHash: string;
  compiledAt: string;
  expiresAt: string;
}

export interface CreateAgentSessionRequest {
  productId: string;
  productSessionId: string;
  workspaceId: string;
  actorUserId: string;
  packageRef: PackageRef;
  executionEnvironment: {
    type: ExecutionEnvironmentType;
    ref: string;
  };
  initialContext?: JsonObject;
}

export interface AgentSessionResponse {
  id: string;
  productId: string;
  workspaceId: string;
  actorUserId: string;
  packageRef: PackageRef;
}

export interface CreateProjectRunRequest {
  projectId?: string;
  project?: CreateProjectRequest;
  agentPackageId: string;
  actorRef: string;
  input: JsonObject;
  contextRefs?: readonly string[];
  requestedPermissions?: readonly JsonObject[];
  callback?: {
    onEvent?: string;
    onResult?: string;
    onBusinessEffectProposal?: string;
  };
  external?: {
    requestRef?: string;
    featureArea?: string;
    labels?: readonly string[];
  };
  idempotencyKey?: string;
}

export interface ProjectRunResponse {
  runId: string;
  id: string;
  status: string;
  projectId: string;
  actorUserId: string;
  inputRef: string;
  idempotencyKey?: string;
  project: Omit<PublicProjectView, "workspace">;
}

export interface CreateProjectSessionRequest {
  id?: string;
  agentPackageId: string;
  agentPackageVersion?: string;
  actorRef: string;
  metadata?: JsonObject;
}

export interface CreateSessionRunRequest {
  sessionId: string;
  input: JsonObject;
  contextPatch?: JsonObject;
  model?: ModelSelection;
  runOptions?: {
    stream?: boolean;
    idempotencyKey?: string;
  };
  metadata?: JsonObject;
}

export type CreateAgentRunRequest = CreateSessionRunRequest;

export interface AgentRunResponse {
  id: string;
  sessionId: string;
  status: string;
}

export interface AgentPackageVersionSource {
  packageId: string;
  version: string;
  sourceType: "cap_author_source" | "manifest" | "bundle";
  source: JsonObject;
}

export interface AgentPackageVersion {
  readonly id: string;
  readonly packageId: string;
  readonly version: string;
  readonly productId?: string;
  readonly manifest?: AgentPackageManifest;
  readonly manifestHash: string;
  readonly promptHash?: string;
  readonly toolSchemaHash?: string;
  readonly policyHash?: string;
  readonly cardSchemaHash?: string;
  readonly memoryScopeHash?: string;
  readonly evalHash?: string;
  readonly status: "draft" | "validated" | "failed_validation" | "approved" | "released" | "rolled_back" | "deprecated" | string;
  readonly createdBy: "human" | "system" | "agent" | string;
  readonly createdAt: string;
  readonly validatedAt?: string;
  readonly evaledAt?: string;
  readonly releasedAt?: string;
  readonly rolledBackAt?: string;
  readonly deprecatedAt?: string;
  readonly evalStatus?: "not_run" | "passed" | "failed" | string;
  readonly validationErrors?: readonly string[];
}

export interface ReleaseAgentPackageRequest {
  channel: "development" | "staging" | "production" | string;
  releasedBy: string;
  metadata?: JsonObject;
}

export interface PermissionExplainRequest {
  runId: string;
  toolName: string;
  input?: JsonObject;
}

export function defineProductIntegration<TManifest extends ProductIntegrationManifest>(manifest: TManifest): TManifest {
  return manifest;
}

export function defineAgentPackage<TManifest extends AgentPackageManifest>(manifest: TManifest): TManifest {
  return manifest;
}

export function defineToolDefinition<TDefinition extends ToolDefinition>(definition: TDefinition): TDefinition {
  return definition;
}

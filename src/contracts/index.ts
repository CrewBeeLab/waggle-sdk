export type JsonValue = null | boolean | number | string | JsonValue[] | { [key: string]: JsonValue };
export type JsonObject = { [key: string]: JsonValue };

export type ActiveTaskStatus = "queued" | "starting" | "running" | "waiting_confirmation";

export interface ActiveTaskItem {
  readonly projectId: string;
  readonly sessionId: string;
  readonly runId: string;
  readonly status: ActiveTaskStatus;
  readonly updatedAt: string;
  readonly requiresAction: boolean;
  readonly eventSequence: number;
}

export interface ActiveTaskSnapshotResponse {
  readonly items: readonly ActiveTaskItem[];
  readonly snapshotAt: string;
  readonly nextCursor?: string;
  readonly hasMore: boolean;
}

export type TaskAttentionKind = "approval_required" | "completed" | "failed" | "cancelled" | "expired";
export type TaskAttentionStatus = "pending" | "resolved" | "succeeded" | "failed" | "cancelled" | "expired";

export interface TaskAttentionItem {
  readonly id: string;
  readonly cursor: string;
  readonly projectId: string;
  readonly sessionId: string;
  readonly runId: string;
  readonly kind: TaskAttentionKind;
  readonly occurredAt: string;
  readonly requiresAction: boolean;
  readonly title: string;
  readonly status: TaskAttentionStatus;
}

export interface TaskAttentionFeedResponse {
  readonly items: readonly TaskAttentionItem[];
  readonly nextCursor?: string;
  readonly hasMore: boolean;
  readonly retention: {
    readonly mode: "source_event_history";
    readonly earliestCursor?: string;
    readonly latestCursor?: string;
  };
}

export interface PackageRef {
  id: string;
  version: string;
}

export type AgentSessionStatus = "active" | "idle" | "archived";

export interface ModelCredentialRef {
  kind: "env" | "secret_store" | "product_integration";
  ref: string;
  productId?: string;
}

export interface ModelSelection {
  providerId: string;
  model: string;
  providerKind?: ModelProviderKind;
  baseUrl?: string;
  credentialRef?: ModelCredentialRef;
  thinkingLevel?: "off" | "minimal" | "low" | "medium" | "high" | "xhigh";
}

export type ModelRuntimeFailureCategory = "connection" | "authentication" | "rate_limit" | "quota" | "timeout" | "output_limit" | "invalid_response" | "adapter";

export type ModelRuntimeFailureCode =
  | "model_provider_connection_failed"
  | "model_provider_authentication_failed"
  | "model_provider_rate_limited"
  | "model_provider_quota_exhausted"
  | "model_provider_timeout"
  | "model_output_limit_reached"
  | "model_provider_invalid_response"
  | "model_adapter_failed";

export interface ModelRuntimeFailure {
  readonly code: ModelRuntimeFailureCode;
  readonly category: ModelRuntimeFailureCategory;
  readonly message: string;
  readonly retryable: boolean;
  readonly upstreamStatus?: number;
  readonly providerCode?: string;
}

export interface AgentRunFailure {
  readonly code: string;
  readonly category: ModelRuntimeFailureCategory | "runtime" | "cancelled" | "expired";
  readonly reason: string;
  readonly retryable: boolean;
  readonly upstreamStatus?: number;
  readonly providerCode?: string;
}

export type ModelProviderKind = "openai-responses" | "openai-chat-completions" | "anthropic-messages" | "google-generative-ai" | "google-vertex" | "bedrock-converse" | "openai-compatible" | "ollama" | "custom";

export interface ModelDefinition {
  name?: string;
  providerKind?: ModelProviderKind;
  status?: "stable" | "preview" | "deprecated";
  supportsToolCalling?: boolean;
  supportsReasoning?: boolean;
  supportsVision?: boolean;
  supportsJsonSchema?: boolean;
  contextWindow?: number;
  maxOutputTokens?: number;
}

export interface ModelCatalogProvider {
  id: string;
  displayName: string;
  kind: ModelProviderKind;
  defaultBaseURL?: string;
  credentialEnvKeys: readonly string[];
  models: Readonly<Record<string, ModelDefinition>>;
}

export interface ModelCatalog {
  version: string;
  generatedAt: string;
  source: { id: string; version: string };
  providers: readonly ModelCatalogProvider[];
}

export type ModelCredentialSource = "os_keychain" | "secret_store" | "env" | "run_ephemeral" | "none";

export interface ModelProviderConfig {
  id: string;
  displayName: string;
  kind: ModelProviderKind;
  baseURL?: string;
  models: Readonly<Record<string, ModelDefinition>>;
  options?: {
    defaultHeaders?: Readonly<Record<string, string>>;
    timeoutMs?: number;
    streamIdleTimeoutMs?: number;
    requestMaxRetries?: number;
    supportsToolCalling?: boolean;
    supportsReasoning?: boolean;
    supportsVision?: boolean;
    supportsJsonSchema?: boolean;
  };
  credentialPolicy: {
    acceptedSources: readonly ModelCredentialSource[];
    defaultEnvKey?: string;
    allowInlineInConfig: false;
  };
}

export type ModelConnectionScope =
  | { type: "user"; userId: string }
  | { type: "project"; projectId: string }
  | { type: "system" };

export type ModelConnectionCredential =
  | { type: "env_ref"; envKey: string }
  | { type: "secret_ref"; secretRef: string }
  | { type: "none" };

export interface ModelConnection {
  id: string;
  displayName: string;
  providerId: string;
  providerKind: ModelProviderKind;
  scope: ModelConnectionScope;
  baseURL?: string;
  models: Readonly<Record<string, ModelDefinition>>;
  defaultModelId?: string;
  credential: ModelConnectionCredential;
  status: "active" | "disabled";
  source: "catalog" | "custom";
  catalogVersion?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateModelConnectionRequest {
  id?: string;
  displayName: string;
  providerId: string;
  providerKind: ModelProviderKind;
  scope: ModelConnectionScope;
  baseURL?: string;
  models: Readonly<Record<string, ModelDefinition>>;
  defaultModelId?: string;
  credential: ModelConnectionCredential;
  source?: "catalog" | "custom";
  catalogVersion?: string;
}

export interface ModelConnectionsResponse {
  modelConnections: readonly ModelConnection[];
}

export type ModelProfileScope =
  | { type: "user"; userId: string }
  | { type: "project"; projectId: string }
  | { type: "agent_package"; packageId: string; version: string }
  | { type: "session"; sessionId: string };

export interface ModelSettings {
  temperature?: number;
  maxOutputTokens?: number;
  reasoningEffort?: "none" | "low" | "medium" | "high";
  verbosity?: "low" | "medium" | "high";
}

export interface ModelProfile {
  id: string;
  scope: ModelProfileScope;
  primary: { providerId: string; modelId: string };
  small?: { providerId: string; modelId: string };
  fallback?: readonly { providerId: string; modelId: string; reason?: "rate_limit" | "unavailable" | "cost" | "policy" }[];
  settings?: ModelSettings;
  credentialRef?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface ModelCredentialRecord {
  id: string;
  providerId: string;
  scope:
    | { type: "user"; userId: string }
    | { type: "project"; projectId: string }
    | { type: "tenant"; tenantRef: string }
    | { type: "run"; runId: string };
  source: ModelCredentialSource;
  secretRef: string;
  displayName?: string;
  fingerprint: string;
  expiresAt?: string;
  createdAt: string;
  lastUsedAt?: string;
  revokedAt?: string;
}

export interface RunModelRequest {
  connectionId?: string;
  providerId?: string;
  providerKind?: ModelProviderKind;
  modelId?: string;
  smallModelId?: string;
  baseUrl?: string;
  settings?: ModelSettings;
  credential?:
    | { type: "secret_ref"; secretRef: string }
    | { type: "env_ref"; envKey: string }
    | { type: "inline_api_key"; apiKey: string; persist: false; ttlSeconds?: number };
  reason?: string;
}

export interface RunModelSurface {
  id: string;
  runId: string;
  projectId?: string;
  sessionId: string;
  agentPackageId: string;
  actorRef: string;
  providerId: string;
  providerKind?: ModelProviderKind;
  connectionId?: string;
  catalogVersion?: string;
  modelId: string;
  smallModelId?: string;
  baseURLHash?: string;
  credentialRef?: string;
  credentialSource: ModelCredentialSource;
  credentialFingerprint?: string;
  settings: ModelSettings;
  resolvedFrom: readonly ("agent_package_default" | "project_config" | "user_config" | "session_profile" | "run_model_request" | "server_default")[];
  policyHash: string;
  modelSchemaHash?: string;
  resolvedAt: string;
  expiresAt?: string;
  explain: readonly { decision: "selected" | "denied" | "fallback"; source: string; message: string }[];
}

export interface ModelPermissionRules {
  runModelSurfaceId: string;
  allowedProviderIds: readonly string[];
  allowedModelIds: readonly string[];
  credentialSource: ModelCredentialSource;
  rawCredentialVisibleToRuntime: false;
}

export interface ResolvedRuntimeModelSelection extends ModelSelection {
  gateway: "waggle_model_gateway";
  source: "waggle_default" | "run_request" | "run_model_surface" | "agent_package_default";
  runModelSurfaceId?: string;
  smallModel?: string;
  settings?: ModelSettings;
  rawProviderKeysAvailableToRunner: false;
}

export interface RunModelSurfaceResponse {
  runModelSurface: RunModelSurface;
}

export interface RunModelSurfaceExplainResponse {
  runId: string;
  explain: readonly JsonObject[];
}

export type RunEventSource = "control_plane" | "runtime" | "model" | "tool_proxy" | "workspace_guard" | "provider" | "user" | "system";
export type RunEventVisibility = "user" | "developer" | "audit" | "product" | "dev_console" | "internal";
export type RunEventRedactionLevel = "none" | "partial" | "full";

export interface RunEventCorrelation {
  messageId?: string;
  messagePartId?: string;
  toolCallId?: string;
  permissionDecisionId?: string;
  confirmationId?: string;
  workspaceOperationId?: string;
  diffId?: string;
  artifactId?: string;
  proposalId?: string;
  runProviderSurfaceId?: string;
  runPermissionBoundaryId?: string;
}

export interface ToolPreview {
  kind: "text" | "code" | "file" | "diff" | "terminal" | "json_summary" | "none";
  label?: string;
  content?: string;
  path?: string;
  language?: string;
  lineCount?: number;
  byteSize?: number;
  truncated?: boolean;
  stdoutPreview?: string;
  stderrPreview?: string;
  exitCode?: number;
  summaryItems?: readonly { readonly label: string; readonly value: string }[];
}

export type ToolFailureCategory = "schema_input" | "patch_parse" | "path_guard" | "policy" | "workspace_view" | "provider" | "internal";

export type ToolFailureRecoveryAction = "revise_input" | "request_permission" | "inspect_workspace" | "retry" | "contact_operator" | "stop";

export interface ToolFailure extends JsonObject {
  category: ToolFailureCategory;
  code: string;
  reason: string;
  recoveryAction: ToolFailureRecoveryAction;
  retryable: boolean;
  inputFingerprint?: string;
}

export interface ToolCallPublicView {
  toolCallId: string;
  toolName?: string;
  displayName: string;
  title: string;
  subtitle?: string;
  summary: string;
  target?: string;
  status: "pending" | "running" | "succeeded" | "failed" | "denied" | "needs_approval";
  effect: "read" | "propose" | "draft" | "event" | "write" | "destructive" | "execute" | "external" | "system" | string;
  riskLevel: "low" | "medium" | "high" | "critical" | "system" | string;
  durationMs?: number;
  inputPreview?: ToolPreview;
  outputPreview?: ToolPreview;
  relatedFiles?: readonly JsonObject[];
  diffRef?: JsonObject;
  artifactRef?: JsonObject;
  confirmationRef?: JsonObject;
  actions?: readonly JsonObject[];
  developerRefs?: JsonObject;
  failure?: ToolFailure;
}

export interface RunEvent {
  id: string;
  eventId?: string;
  runId: string;
  sessionId: string;
  projectId?: string;
  sequence: number;
  type: string;
  timestamp: string;
  payload: JsonObject;
  source?: RunEventSource;
  visibility: RunEventVisibility;
  redactionLevel?: RunEventRedactionLevel;
  correlation?: RunEventCorrelation;
  schemaVersion?: "waggle.run_event.v1.1" | string;
}

export type RunEventType =
  | "run.created"
  | "run.session_resolved"
  | "run.package_loaded"
  | "run.permission_boundary_compiled"
  | "run.context_packed"
  | "run.worker_scheduled"
  | "run.started"
  | "run.progress"
  | "run.loop.phase_changed"
  | "message.part.started"
  | "message.part.delta"
  | "message.part.completed"
  | "message.delta"
  | "message.completed"
  | "tool.call.started"
  | "tool.call.input.available"
  | "tool.call.output.delta"
  | "tool.call.completed"
  | "tool.call.failed"
  | "tool.call.denied"
  | "permission.decision"
  | "permission.decision.recorded"
  | "confirmation.required"
  | "confirmation.resolved"
  | "confirmation.requested"
  | "confirmation.recorded"
  | "workspace.operation.recorded"
  | "diff.created"
  | "artifact.created"
  | "business_effect.proposed"
  | "run.succeeded"
  | "run.failed"
  | "run.cancelled"
  | "run.expired"
  | "run.completed"
  | (string & {});

export interface MessageRunEventPayload extends JsonObject {
  role?: "assistant" | "user" | "system" | "tool" | string;
  messageId?: string;
  messagePartId?: string;
  kind?: "text" | "thinking" | string;
  content?: string;
  delta?: string;
  finalText?: string;
  status?: "completed" | string;
  renderHint?: "plain_streaming" | "markdown" | string;
}

export type RunProgressPhase = "preparing" | "model" | "tool" | "waiting_for_confirmation" | "finalizing";

export interface RunProgressPayload extends JsonObject {
  phase: RunProgressPhase;
  lastProgressAt: string;
}

export interface ToolCallRunEventPayload extends JsonObject {
  toolCallId?: string;
  toolName?: string;
  input?: JsonObject;
  output?: JsonObject;
  reason?: string;
  failure?: ToolFailure;
}

export interface PermissionDecisionRunEventPayload extends JsonObject {
  toolCallId?: string;
  toolName?: string;
  decision?: "allow" | "ask" | "deny" | string;
  reason?: string;
}

export interface ConfirmationRequestedRunEventPayload extends JsonObject {
  confirmationRequired?: true;
  proposalId?: string;
  toolCallId?: string;
  toolName?: string;
  reason?: string;
}

export type ProductVisibleRunEvent = RunEvent & {
  type: RunEventType;
  payload: JsonObject | RunProgressPayload | MessageRunEventPayload | ToolCallRunEventPayload | PermissionDecisionRunEventPayload | ConfirmationRequestedRunEventPayload;
};

export interface BusinessEffectProposal {
  id: string;
  proposalId?: string;
  type?: "business_effect_proposal";
  domain?: string;
  runId: string;
  projectId?: string;
  productId: string;
  workspaceId: string;
  sessionId?: string;
  agentPackageId?: string;
  kind: "business_effect_proposal";
  title?: string;
  summary: string;
  actions: readonly JsonObject[];
  effects?: readonly JsonObject[];
  requiresConfirmation: true;
  requiresProductConfirmation?: true;
  confirmationOwner?: "product";
  productUi?: {
    cardKind: string;
    exposeToolNameToUser: false;
    primaryActionLabel?: string;
    secondaryActions?: readonly string[];
  };
  editable: boolean;
  riskLevel: "low" | "medium" | "high" | "critical";
  sourceRefs: readonly JsonObject[];
  evidenceRefs?: readonly JsonObject[];
  confidence?: number;
  status?: "proposed" | "superseded" | "approved" | "rejected" | "committed" | "expired";
  createdAt: string;
  expiresAt?: string;
}

export interface ProductConfirmationDecision {
  confirmationId: string;
  proposalId: string;
  projectId: string;
  runId: string;
  actorRef: string;
  decision: "approve" | "reject" | "revise_via_chat" | "expire";
  productEventId: string;
  decidedAt: string;
  approvedEffects?: readonly JsonObject[];
  rejectedEffects?: readonly string[];
  revisionMessage?: string;
  productAuditRef: string;
  signature: string;
}

export interface ProductCommitResult {
  proposalId: string;
  confirmationId: string;
  projectId: string;
  runId: string;
  productCommitId: string;
  status: "committed" | "partially_committed" | "failed" | "rolled_back";
  commitSummary: string;
  productAuditRef: string;
  committedAt: string;
  payloadHash: string;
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

export interface RunFailedPayload extends JsonObject {
  readonly code: string;
  readonly category: ModelRuntimeFailureCategory | "runtime";
  readonly message: string;
  readonly reason: string;
  readonly retryable: boolean;
  readonly upstreamStatus?: number;
  readonly providerCode?: string;
}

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
    modelCatalog?: boolean;
    modelConnections?: boolean;
    desktopSidecar?: boolean;
    workerPool?: boolean;
    sandbox?: boolean;
    taskAttentionFeed?: boolean;
    governedRunEvidence?: { version: "v1"; maximumPageSize: number };
    activeTaskSnapshot?: boolean;
    artifactCenter?: boolean;
    artifactContent?: boolean;
    artifactDownload?: boolean;
    artifactRichPreview?: boolean;
    artifactExport?: boolean;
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

export type RunDiffContentAvailability = "available" | "redacted" | "binary_unavailable" | "oversized_unavailable";

export interface RunDiffChangedFile {
  path: string;
  status: "added" | "modified" | "deleted" | "renamed";
  additions: number;
  deletions: number;
  contentAvailability: RunDiffContentAvailability;
  redacted: boolean;
  binary: boolean;
  truncated: boolean;
  beforeHash: string | null;
  afterHash: string | null;
  unavailableReason?: string;
}

export interface RunDiffResponse {
  diffId: string;
  toolCallId: string;
  workspaceOperationId: string;
  operation: "patch" | "revert";
  changedFiles: readonly RunDiffChangedFile[];
  additions: number;
  deletions: number;
  contentAvailable: boolean;
  snapshotHash: string;
  diffSummary: string;
  createdAt: string;
}

export interface RunDiffFile extends Omit<RunDiffChangedFile, "beforeHash" | "afterHash"> {
  beforeExists: boolean;
  afterExists: boolean;
  beforeHash?: string;
  afterHash?: string;
  beforeContent?: string;
  afterContent?: string;
  unifiedDiff?: string;
}

export interface RunDiffFileResponse {
  diffId: string;
  snapshotHash: string;
  file: RunDiffFile;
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
export type ToolEffect = "read" | "propose" | "draft" | "event" | "write" | "destructive" | "execute" | "external" | "system";
export type RiskLevel = "low" | "medium" | "high" | "critical" | "system";
export type ProjectStatus = "active" | "archived" | "deleted";
export type ProjectTemplateId = "desktop-default" | "product-provider-default" | string;
export type FileSystemAdapterKind = "process_local" | "managed_workspace";
export type LegacyFileSystemBindingDriver = "host_local" | "sandbox_virtual";
export type FileSystemBindingDriver = FileSystemAdapterKind | LegacyFileSystemBindingDriver;
export type WorkspacePlacement = "desktop_local" | "docker_managed" | "server_managed" | "docker_bind_mount";

export interface ProjectExternalRef {
  provider: string;
  tenantRef?: string;
  projectRef?: string;
  externalRef: string;
}

export interface ProjectFileSystemConfig {
  driver: FileSystemBindingDriver;
  placement?: WorkspacePlacement;
  rootRef?: string;
  displayPath?: string;
  containerPath?: string;
  accessMode?: "read_only" | "staged_write" | "read_write";
  shellMode?: "deny" | "ask" | "allow";
}

export interface ProjectMetadata {
  labels?: readonly string[];
  createdFromTemplate?: string;
  productFamily?: string;
  [key: string]: unknown;
}

export interface FileSystemBinding {
  id: string;
  projectId: string;
  capabilityProviderId: "waggle.filesystem";
  driver: FileSystemBindingDriver;
  placement?: WorkspacePlacement;
  rootRef?: string;
  displayPath?: string;
  containerPath?: string;
  canonicalRoot?: string;
  stateRootRef: string;
  accessMode: "read_only" | "staged_write" | "read_write";
  shellMode?: "deny" | "ask" | "allow";
  secretPolicyRef: string;
  retentionPolicyRef: string;
  status: "active" | "disabled";
  createdAt: string;
  updatedAt: string;
}

export type ProjectCapabilityBindingStatus = "active" | "disabled";

export interface ProjectCapabilityBindingInput {
  providerId: string;
  providerInstallationId?: string;
  capabilities: readonly string[];
  configRef?: string;
  config?: JsonObject;
  policyOverrides?: JsonObject;
}

export interface ProjectCapabilityBinding {
  id: string;
  projectId: string;
  providerId: string;
  providerInstallationId?: string;
  capabilities: readonly string[];
  configRef?: string;
  config?: JsonObject;
  policyOverrides?: JsonObject;
  status: ProjectCapabilityBindingStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProjectCapabilityBindingRequest extends ProjectCapabilityBindingInput {}

export interface PatchProjectCapabilityBindingRequest {
  capabilities?: readonly string[];
  configRef?: string;
  config?: JsonObject;
  policyOverrides?: JsonObject;
  status?: ProjectCapabilityBindingStatus;
}

export interface ProjectCapabilityBindingsResponse {
  projectId: string;
  bindings: readonly ProjectCapabilityBinding[];
}

export interface ProjectCapabilityBindingResponse {
  projectId: string;
  binding: ProjectCapabilityBinding;
}

export interface CapabilityDefinition {
  providerId: string;
  displayName: string;
  builtIn: boolean;
  capabilities: readonly string[];
  defaultPolicy?: JsonObject;
  description?: string;
}

export interface CapabilityDefinitionsResponse {
  capabilities: readonly CapabilityDefinition[];
}

export interface ProjectTemplate {
  id: ProjectTemplateId;
  version: string;
  displayName: string;
  description: string;
  status: "active" | "deprecated";
  defaultPolicy: JsonObject;
  defaultFilesystem: ProjectFileSystemConfig;
  defaultCapabilityBindings: readonly ProjectCapabilityBindingInput[];
  defaultAgentPackages?: { default?: string; optional?: readonly string[] };
  providerSetupHints?: readonly JsonObject[];
  createdAt: string;
  updatedAt: string;
}

export interface ProjectTemplatesResponse {
  templates: readonly ProjectTemplate[];
}

export interface ProjectTemplatePreviewRequest {
  displayName?: string;
  metadata?: ProjectMetadata;
  filesystem?: ProjectFileSystemConfig;
  policy?: JsonObject;
  capabilityBindings?: readonly ProjectCapabilityBindingInput[];
}

export interface ProjectTemplatePreviewResponse {
  template: ProjectTemplate;
  project: CreateProjectRequest;
  policy: JsonObject;
  filesystem: ProjectFileSystemConfig;
  capabilityBindings: readonly ProjectCapabilityBindingInput[];
  metadata: ProjectMetadata;
}

export interface ProjectFilesystemResponse {
  projectId: string;
  filesystem: FileSystemBinding;
}

export interface ProjectFilesystemVerificationResponse {
  projectId: string;
  filesystem?: FileSystemBinding;
  verification: JsonObject;
}

export type ProjectFileErrorCode = "denied" | "not_found" | "secret_redacted" | "unavailable";

export interface ProjectFileTreeEntry {
  path: string;
  name: string;
  kind: "file" | "directory" | "other";
  size?: number;
  modifiedAt?: string;
}

export interface ProjectFilesResponse {
  projectId: string;
  path: string;
  entries: readonly ProjectFileTreeEntry[];
  nextCursor?: string;
  truncated: boolean;
}

export interface ProjectFileContentResponse {
  projectId: string;
  path: string;
  content: string;
  encoding: "utf-8";
  contentHash: string;
  startLine: number;
  endLine: number;
  totalLines: number;
  truncated: boolean;
}

export interface ProjectFilesOptions {
  actorRef: string;
  path?: string;
  depth?: number;
  limit?: number;
  cursor?: string;
}

export interface ProjectFileContentOptions {
  actorRef: string;
  path: string;
  startLine?: number;
  endLine?: number;
  maxBytes?: number;
}

export interface ProjectArtifactsOptions {
  /** Optional narrowing hint; server authentication remains authoritative. */
  actorRef?: string;
  limit?: number;
  cursor?: string;
}

export interface ProjectArtifactContentOptions {
  actorRef: string;
  purpose?: "preview" | "download";
  offset?: number;
  maxBytes?: number;
}

export type PublicProjectWorkspaceClassification = "local_folder" | "managed_workspace" | "product_workspace" | "unavailable";

export interface PublicProjectWorkspaceSummary {
  classification: PublicProjectWorkspaceClassification;
  displayPath?: string;
}

export interface PublicProjectView {
  projectId: string;
  displayName: string;
  status: ProjectStatus;
  workspaceSummary?: PublicProjectWorkspaceSummary;
  external?: ProjectExternalRef;
  metadata?: ProjectMetadata;
  createdAt: string;
  updatedAt: string;
}

export type ProjectArtifactKind = "document" | "data" | "image" | "archive" | "binary" | "unknown";
export type ProjectArtifactStatus = "available" | "missing" | "unavailable";

export interface ProjectArtifactView {
  artifactId: string;
  projectId: string;
  runId: string;
  toolCallId: string;
  path: string;
  displayName: string;
  kind: ProjectArtifactKind;
  mediaType?: string;
  sizeBytes?: number;
  revision: number;
  status: ProjectArtifactStatus;
  preview: {
    mode: "safe_text" | "download_only" | "unavailable";
    maxBytes?: number;
    activeContent: "blocked";
    scripts: "blocked";
    externalResources: "blocked";
  };
  download: {
    available: boolean;
    maxChunkBytes: number;
  };
  provenance: {
    agentPackage?: PackageRef & { displayName?: string; agentId?: string };
    runSummary: {
      status: AgentRunStatus;
      createdAt: string;
      completedAt?: string;
    };
    runRef: { runId: string };
    toolCallRef: { runId: string; toolCallId: string };
    evidenceRef: { runId: string; artifactId: string };
    diffRef?: { runId: string; diffId: string };
  };
  packageRef?: PackageRef;
  contentHash?: string;
  createdAt: string;
}

export interface ProjectArtifactsResponse {
  projectId: string;
  artifacts: readonly ProjectArtifactView[];
  truncated: boolean;
  nextCursor?: string;
}

export interface ProjectArtifactContentResponse {
  projectId: string;
  artifactId: string;
  displayName: string;
  kind: ProjectArtifactKind;
  mediaType: string;
  revision: number;
  purpose: "preview" | "download";
  encoding: "base64";
  content: string;
  contentHash: string;
  range: {
    offset: number;
    endOffset: number;
    length: number;
    totalBytes: number;
    truncated: boolean;
    nextOffset?: number;
  };
  contentDisposition: {
    type: "inline" | "attachment";
    filename: string;
  };
  security: {
    rendering: "text_only" | "download_only";
    activeContent: "blocked";
    scripts: "blocked";
    externalResources: "blocked";
  };
}

export type GovernedEvidenceOutcome = "pending" | "succeeded" | "failed" | "cancelled" | "expired";
export type GovernedEvidenceValidationStatus = "pending" | "passed" | "failed" | "not_available";
export type GovernedEvidenceStage = "accepted" | "preparing" | "executing" | "governed_tool_use" | "waiting_for_approval" | "finalizing" | "terminal";
export type GovernedEvidenceDetail =
  | { kind: "stage"; stage: GovernedEvidenceStage; status: "pending" | "passed" | "failed" | "denied" | "not_available" | "available"; occurredAt: string }
  | { kind: "verification"; category: "runtime_result" | "tool_execution" | "artifact_integrity" | "change_review"; status: GovernedEvidenceValidationStatus; count: number; occurredAt: string }
  | { kind: "decision"; category: "approval" | "policy"; outcome: "approved" | "denied" | "allowed" | "confirmation_required" | "pending"; count: number; occurredAt: string }
  | { kind: "artifact"; resource: "project_artifact_center"; artifactKind: ProjectArtifactKind; status: ProjectArtifactStatus; occurredAt: string }
  | { kind: "change"; resource: "run_changes"; status: "available"; occurredAt: string };

export interface GovernedEvidenceOptions { actorRef?: string; limit?: number; cursor?: string }

export interface GovernedRunEvidenceResponse {
  schemaVersion: "waggle.governed_evidence.v1";
  capability: { id: "governed_run_evidence"; version: "v1" };
  scope: { projectId: string; sessionId: string; runId: string };
  status: GovernedEvidenceOutcome;
  createdAt: string;
  availableAt: string;
  availability: "partial" | "complete";
  summary: {
    outcome: GovernedEvidenceOutcome;
    validation: GovernedEvidenceValidationStatus;
    stageCount: number;
    approvalCounts: { required: number; approved: number; denied: number; pending: number };
    policyCounts: { allowed: number; confirmationRequired: number; denied: number };
    artifactCount: number;
    changeCount: number;
  };
  details: readonly GovernedEvidenceDetail[];
  detailCount: number;
  truncated: boolean;
  nextCursor?: string;
  retention: { mode: "project_lifecycle"; projectStatus: "active" };
  redaction: { secretsIncluded: false; promptsIncluded: false; rawTraceIncluded: false; toolPayloadsIncluded: false; fileContentIncluded: false; internalExecutionIdsIncluded: false };
}

export interface ListProjectsResponse {
  projects: readonly PublicProjectView[];
}

export interface ListProjectsRequest {}

export interface ProjectResponse {
  project: PublicProjectView;
}

export interface CreateProjectRequest {
  displayName: string;
  externalRef?: string;
  external?: Partial<ProjectExternalRef>;
  templateId?: ProjectTemplateId;
  metadata?: ProjectMetadata;
  filesystem?: ProjectFileSystemConfig;
  capabilityBindings?: readonly ProjectCapabilityBindingInput[];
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
  archivedAt?: string;
  latestRunSummary?: PublicProjectSessionLatestRunSummary;
  metadata?: JsonObject;
}

export type PublicProjectSessionRunStatus = "idle" | "running" | "waiting_for_approval" | "succeeded" | "failed" | "cancelled" | "expired";

export interface PublicProjectSessionLatestRunSummary {
  /** Absent only when status is idle because the Session has no Runs. */
  runId?: string;
  status: PublicProjectSessionRunStatus;
  updatedAt: string;
  pendingConfirmationCount: number;
}

export interface ListProjectSessionsOptions {
  includeArchived?: boolean;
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
  providerBundle?: ProviderBundle;
}

export interface ProviderBundle {
  schemaVersion: "waggle.provider-bundle.v0.2" | string;
  providerId: string;
  version: string;
  displayName: string;
  metadata?: JsonObject;
  transport: ProviderTransportDefinition;
  capabilities: {
    tools?: readonly ToolDefinition[];
    contexts?: readonly ContextDefinition[];
    callbacks?: readonly CallbackEventDefinition[];
    confirmations?: readonly ConfirmationBridgeDefinition[];
  };
  compatibility: { waggleProtocol: string; providerSchema: string };
  riskDefaults?: Partial<Record<"read" | "propose" | "write" | "destructive" | "execute" | "external", "allow" | "deny" | "ask" | "product_confirmation_required">>;
}

export interface ProviderTransportDefinition {
  protocol: "http";
  baseUrl?: string;
  healthPath?: string;
  capabilitiesResolvePath?: string;
  toolsInvokePath?: string;
  contextsFetchPath?: string;
  callbacksDeliverPath?: string;
  confirmationsDescribePath?: string;
  auth: { mode: "hmac" | "mTLS" | "service_token" | "none"; audience?: string; credentialScope: "provider_transport_only" | "product_backend_only" };
}

export type ProviderTransportConfig = ProviderTransportDefinition;

export interface CallbackEventDefinition { eventType: string; schemaRef: string; delivery?: "outbox_retry" | "fire_and_forget"; description?: string }

export interface ProviderBundleRegistryRecord {
  kind: "ProviderBundleRegistryRecord";
  providerId: string;
  bundle: ProviderBundle;
  status: "draft" | "registered" | "verified" | "disabled" | "deprecated";
  registryVersion: number;
  verification: JsonObject;
  createdAt: string;
  updatedAt: string;
}

export interface ProviderBundlesResponse {
  providerBundles: readonly ProviderBundleRegistryRecord[];
}

export interface ProviderInstallation {
  id: string;
  providerId: string;
  providerVersion: string;
  externalSystemId: string;
  tenantRef?: string;
  status: "pending" | "active" | "suspended" | "deprecated";
  authRef: string;
  transport: ProviderTransportConfig;
  health: JsonObject;
  contractTestResult?: JsonObject;
  createdAt: string;
  updatedAt: string;
}

export interface CreateProviderInstallationRequest {
  id?: string;
  providerId: string;
  providerVersion: string;
  externalSystemId: string;
  tenantRef?: string;
  authRef: string;
  transport: ProviderTransportConfig;
}

export type ProviderAvailabilityScope = { type: "external_system"; externalSystemId: string } | { type: "tenant"; tenantRef: string } | { type: "project"; projectId: string } | { type: "actor"; actorRef: string };

export interface ProviderAvailability {
  id: string;
  providerInstallationId: string;
  scope: ProviderAvailabilityScope;
  allowedProviderFamilies?: readonly string[];
  allowedCapabilities?: readonly string[];
  policyHints?: JsonObject;
  status: "active" | "disabled";
  createdAt: string;
  updatedAt: string;
}

export interface CreateProviderAvailabilityRequest {
  providerInstallationId: string;
  scope: ProviderAvailabilityScope;
  allowedProviderFamilies?: readonly string[];
  allowedCapabilities?: readonly string[];
  policyHints?: JsonObject;
  status?: "active" | "disabled";
}

export interface PatchProviderAvailabilityRequest {
  allowedProviderFamilies?: readonly string[];
  allowedCapabilities?: readonly string[];
  policyHints?: JsonObject;
  status?: "active" | "disabled";
}

export interface ProviderAvailabilityResponse { providerAvailability: readonly ProviderAvailability[] }

export interface AgentPackageProviderRequirement {
  agentPackageId: string;
  version: string;
  requiredTools?: readonly string[];
  optionalTools?: readonly string[];
  requiredContexts?: readonly string[];
  optionalContexts?: readonly string[];
  requiredCallbacks?: readonly string[];
  optionalCallbacks?: readonly string[];
  requiredConfirmationBridges?: readonly string[];
  optionalConfirmationBridges?: readonly string[];
  businessEffects?: { mode: "none" | "proposal_only" | "product_commit_after_confirmation"; confirmationOwner: "waggle" | "product" };
}

export interface SessionProviderProfile {
  id: string; projectId: string; sessionId: string; agentPackageId: string; profileName: string;
  enabledOptionalTools?: readonly string[]; enabledOptionalContexts?: readonly string[]; enabledOptionalCallbacks?: readonly string[]; selectedConfirmationBridge?: string; policyOverrides?: JsonObject; createdAt: string; updatedAt: string;
}

export interface CreateSessionProviderProfileRequest { profileName: string; enabledOptionalTools?: readonly string[]; enabledOptionalContexts?: readonly string[]; enabledOptionalCallbacks?: readonly string[]; selectedConfirmationBridge?: string; policyOverrides?: JsonObject }
export type PatchSessionProviderProfileRequest = Partial<CreateSessionProviderProfileRequest>;

export interface RunProviderRequest { requestedTools?: readonly string[]; requestedContexts?: readonly string[]; requestedCallbacks?: readonly string[]; requestedConfirmationBridge?: string; contextHints?: JsonObject; businessEffectHints?: JsonObject; reason?: string }

export interface ResolvedToolCapability { toolName: string; providerId: string; providerInstallationId: string; inputSchemaHash: string; outputSchemaHash: string; effect: "read" | "propose" | "write" | "destructive" | "execute" | "external"; riskLevel: "low" | "medium" | "high" | "critical"; defaultDecision: "allow" | "deny" | "ask" | "product_confirmation_required"; confirmationOwner: "waggle" | "product" | "none"; idempotencyRequired: boolean; rateLimitPolicyRef?: string; redactionPolicyRef?: string; auditPolicyRef?: string; agentCallable: boolean; requiresConfirmedProposal?: boolean }
export interface ResolvedContextCapability { contextKey: string; providerId: string; providerInstallationId: string; type: "snapshot" | "summary" | "refs" | "controlled_search" | "range"; inputSchemaHash?: string; outputSchemaHash: string; maxBytes?: number; maxItems?: number; freshness: "run_start" | "on_demand" | "session_start" | "cached"; redactionPolicyRef: string; evidencePolicy: "store_snapshot" | "store_ref_hash" | "store_summary_only" | "none" }
export interface ResolvedCallbackCapability { eventType: string; providerId: string; providerInstallationId: string; endpointRef: string; delivery: "outbox_retry" | "fire_and_forget"; schemaHash: string; idempotencyRequired: true }
export interface ResolvedConfirmationCapability { bridgeName: string; providerId: string; providerInstallationId: string; proposalTypes: readonly string[]; supportedDecisions: readonly ("approve" | "reject" | "revise_via_chat" | "expire")[]; schemaHash: string; confirmationOwner: "product" }
export interface ProviderSurfaceExplain { code: string; level: "info" | "warning" | "error"; message: string; details?: JsonObject }
export interface RunProviderSurface { id: string; runId: string; projectId: string; sessionId: string; agentPackageId: string; actorRef: string; providerInstallations: readonly { installationId: string; providerId: string; providerVersion: string; healthAtResolution: string }[]; tools: readonly ResolvedToolCapability[]; contexts: readonly ResolvedContextCapability[]; callbacks: readonly ResolvedCallbackCapability[]; confirmations: readonly ResolvedConfirmationCapability[]; policyHash: string; providerSchemaHash: string; resolvedAt: string; expiresAt: string; explain: readonly ProviderSurfaceExplain[] }
export interface RunProviderSurfaceResponse { runProviderSurface: RunProviderSurface }
export interface RunProviderSurfaceExplainResponse { runId: string; explain: readonly ProviderSurfaceExplain[] }
export interface ProviderRequestSignature { mode: "hmac" | "mTLS" | "service_token" | "none"; value?: string; keyId?: string }
export interface ProviderResponseSignature { mode: "hmac" | "mTLS" | "service_token" | "none"; value?: string; keyId?: string }
export interface ProviderRequestEnvelope<TPayload = unknown> { requestId: string; providerId: string; providerInstallationId: string; runRef?: { projectId: string; sessionId?: string; runId?: string; agentPackageId?: string; actorRef?: string; runProviderSurfaceId?: string; runPermissionBoundaryId?: string }; idempotencyKey?: string; sentAt: string; protocolVersion: string; schemaHash?: string; payload: TPayload; signature: ProviderRequestSignature }
export interface ProviderResponseEnvelope<TOutput = unknown> { requestId: string; status: "ok" | "denied" | "degraded" | "error"; output?: TOutput; error?: { code: string; message: string; details?: JsonObject }; auditRef?: string; redactionSummary?: JsonObject; producedAt: string; signature?: ProviderResponseSignature }
export interface ProviderCapabilityResolvePayload { project: { projectId: string; externalRef?: string; external?: { provider?: string; tenantRef?: string; projectRef?: string } }; session?: { sessionId: string; agentPackageId: string; sessionProviderProfileId?: string }; run: { runId: string; agentPackageId: string; actorRef: string; taskKind?: string; requestedTools?: readonly string[]; requestedContexts?: readonly string[]; requestedCallbacks?: readonly string[]; requestedConfirmationBridge?: string; contextHints?: JsonObject }; packageRequirements: AgentPackageProviderRequirement; boundaryDraft: { confirmationOwner: "waggle" | "product"; directMode: boolean; productMode: boolean } }
export interface ProviderCapabilityResolveOutput { enabledTools?: readonly string[]; enabledContexts?: readonly string[]; enabledCallbacks?: readonly string[]; enabledConfirmationBridges?: readonly string[]; policyHints?: JsonObject; productVisibility?: { exposeToolNameToUser: false; userVisibleCapabilitySummary?: string }; expiresAt?: string }
export interface ToolInvokePayload { toolCallId: string; toolName: string; input: unknown; schemaHash: string; boundaryHash: string; productMode: boolean; directMode: boolean }
export interface ToolInvokeOutput { toolCallId: string; result: unknown; resultSchemaHash: string; userVisibleText?: string; auditRef?: string }
export interface ContextFetchPayload { contextFetchId: string; contextKey: string; input?: unknown; maxBytes?: number; maxItems?: number; freshness: "run_start" | "on_demand" | "cached" }
export interface ContextFetchOutput { contextKey: string; value: unknown; snapshotVersion?: string; evidence?: { policy: "store_snapshot" | "store_ref_hash" | "store_summary_only" | "none"; hash?: string; summary?: string; ref?: string } }
export interface CallbackDeliverPayload { eventId: string; eventType: string; sequence: number; runId: string; payload: unknown; idempotencyKey: string }
export interface CallbackDeliverOutput { accepted: boolean; productEventRef?: string; duplicate?: boolean }
export interface ConfirmationDescribePayload { proposalId: string; proposalType: string; proposal: unknown; requestedBridge: string }
export interface ConfirmationDescribeOutput { cardKind: string; title: string; summary: string; userVisibleEffects: readonly JsonObject[]; supportedDecisions: readonly ("approve" | "reject" | "revise_via_chat" | "expire")[] }

export interface ProviderInstallationsResponse {
  providerInstallations: readonly ProviderInstallation[];
}

export interface ContextDefinition {
  key: string;
  providerRef: string;
  description: string;
  type: "snapshot" | "summary" | "refs" | "controlled_search" | "range";
  inputSchemaRef?: string;
  outputSchemaRef: string;
  maxBytes?: number;
  maxItems?: number;
  freshness: "run_start" | "on_demand" | "session_start" | "cached";
  redactionPolicyRef: string;
  evidencePolicy: "store_snapshot" | "store_ref_hash" | "store_summary_only" | "none";
  productVisibilityRules?: readonly string[];
  allowedAgentPackages?: readonly string[];
}

export interface ProviderToolsResponse {
  providerId: string;
  tools: readonly ToolDefinition[];
}

export interface ProviderContextsResponse {
  providerId: string;
  contexts: readonly ContextDefinition[];
}

export interface ContextDefinitionsValidationRequest {
  contexts: readonly ContextDefinition[];
}

export interface ContextDefinitionsValidationResponse {
  ok: boolean;
  errors: readonly string[];
}

export interface CallbackEventEnvelope<TPayload = unknown> {
  eventId: string;
  eventType: "run.lifecycle" | "run.progress" | "message.delta" | "message.completed" | "tool.call.public_view" | "business_effect.proposed" | "confirmation.required" | "confirmation.resolved" | "artifact.created" | "evidence.ready" | "run.terminal";
  providerId: string;
  projectId: string;
  runId: string;
  sessionId?: string;
  sequence: number;
  idempotencyKey: string;
  occurredAt: string;
  payload: TPayload;
  signature: string;
  redactionLevel: "none" | "partial" | "full";
}

export interface ConfirmationBridgeDefinition {
  providerId: string;
  owner: "product";
  mode: "callback_then_decide" | "product_polling";
  supportedProposalTypes: readonly string[];
  supportedDecisions: readonly ("approve" | "reject" | "revise_via_chat" | "expire")[];
  decisionEndpoint?: string;
  callbackEventTypes: readonly ("business_effect.proposed" | "confirmation.required")[];
  productUiContract: {
    cardKinds: readonly string[];
    exposeToolNameToUser: false;
    requireBusinessSummary: true;
    allowStructuredRevision: boolean;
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
  readonly defaultAgentId?: string;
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
  defaultAgentId: string;
  agents: readonly AgentDefinition[];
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
  providerRequirements?: AgentPackageProviderRequirement;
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

export interface AgentDefinition {
  agentId: string;
  displayName: string;
  role: "lead" | "planner" | "executor" | "reviewer" | "researcher" | "critic" | "assistant" | "custom";
  description?: string;
  runnable?: { fromRunRequest: boolean; default?: boolean; allowedTaskKinds?: readonly string[] };
  requirementsOverlay?: JsonObject;
  policyOverlay?: { allowedTools?: readonly string[]; askTools?: readonly string[]; deniedTools?: readonly string[]; allowedContexts?: readonly string[]; allowedWorkspaceActions?: readonly string[] };
  delegation?: { canDelegateTo?: readonly string[]; canBeDelegatedBy?: readonly string[]; requiresReturnSummary?: boolean; returnContract?: "findings" | "review" | "patch" | "proposal" | "freeform" };
  modelPreference?: { modelProfileId?: string; reasoningEffort?: "auto" | "low" | "medium" | "high" };
}

export interface AgentSessionRecord {
  id: string;
  productId: string;
  productSessionId: string;
  workspaceId: string;
  actorUserId: string;
  packageRef: PackageRef;
  status: AgentSessionStatus;
  environmentId: string;
  currentWorkerId?: string;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  /** @deprecated Use archivedAt. Retained only for historical persisted records. */
  closedAt?: string;
  metadata?: JsonObject;
}

export interface AgentRunRecord {
  id: string;
  sessionId: string;
  projectId?: string;
  productId: string;
  workspaceId: string;
  actorUserId: string;
  packageRef: PackageRef;
  requestedAgentPackageId?: string;
  requestedAgentId?: string;
  resolvedAgentPackageSource?: "request" | "session_binding" | "project_default" | "template_expanded_default" | "deployment_default" | "waggle_builtin_default";
  resolvedAgentId?: string;
  resolvedAgentSource?: "request" | "session_default" | "project_default" | "package_default" | "single_runnable_agent";
  status: AgentRunStatus;
  inputRef: string;
  model?: ModelSelection;
  runModelSurfaceId?: string;
  runPermissionBoundaryId?: string;
  workspaceViewId?: string;
  workerId?: string;
  environmentId?: string;
  idempotencyKey?: string;
  startedAt?: string;
  completedAt?: string;
  createdAt: string;
  updatedAt?: string;
  failure?: AgentRunFailure;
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
  providerRef?: string;
  implementationType?: "product_provider" | "product_api" | "waggle_builtin" | "external_adapter" | "native_harness";
  requiredScope: string;
  riskLevel: RiskLevel;
  confirmationRequired: boolean;
  defaultDecision?: "allow" | "deny" | "ask" | "product_confirmation_required";
  confirmationOwner?: "waggle" | "product" | "none";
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
  outputContract?: "ToolResult" | "BusinessEffectProposal" | "ArtifactRef" | "ContextRef";
  agentCallable?: boolean;
  requiresConfirmedProposal?: boolean;
  requiresProductSignature?: boolean;
  directMode?: { defaultDecision?: "allow" | "deny" | "ask"; userVisibleLabel?: string };
  productMode?: { exposeToolNameToUser: false; proposalRequired?: boolean; commitRequiresProductConfirmation?: boolean };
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
  rootAgentId?: string;
  allowedAgentIds?: readonly string[];
  agentRules?: JsonObject;
  agentGraphHash?: string;
  environmentRef: string;
  allowedTools: readonly string[];
  askTools: readonly string[];
  deniedTools: readonly string[];
  confirmationRules: readonly JsonObject[];
  providerRules?: JsonObject;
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
  agentPackageId?: string;
  agentPackageVersion?: string;
  agentId?: string;
  actorRef: string;
  input: JsonObject;
  contextRefs?: readonly string[];
  requestedPermissions?: readonly JsonObject[];
  providerRequest?: RunProviderRequest;
  modelRequest?: RunModelRequest;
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
  agentPackageId: string;
  agentPackageVersion: string;
  requestedAgentPackageId?: string;
  requestedAgentId?: string;
  resolvedAgentPackageSource?: "request" | "session_binding" | "project_default" | "template_expanded_default" | "deployment_default" | "waggle_builtin_default";
  resolvedAgentId?: string;
  resolvedAgentSource?: "request" | "session_default" | "project_default" | "package_default" | "single_runnable_agent";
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
  agentId?: string;
  agentPackageId?: string;
  /** @deprecated Use agentId. Accepted as a compatibility alias by Control Plane. */
  requestedAgentId?: string;
  /** @deprecated Use agentPackageId. Accepted as a compatibility alias by Control Plane. */
  requestedAgentPackageId?: string;
  input: JsonObject;
  contextPatch?: JsonObject;
  model?: ModelSelection;
  modelRequest?: RunModelRequest;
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

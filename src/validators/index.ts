export interface ValidationDiagnostic {
  level: "error" | "warning" | "info";
  code: string;
  path: string;
  message: string;
  suggestion?: string;
}

export interface ValidationReport {
  ok: boolean;
  diagnostics: ValidationDiagnostic[];
}

export function okReport(): ValidationReport {
  return { ok: true, diagnostics: [] };
}

export function validateProductIntegrationManifest(value: unknown): ValidationReport {
  const base = validateObject(value, "product-integration");
  if (!base.ok) return base;
  const record = asRecord(value);
  const toolProvider = asRecord(record.toolProvider);
  const confirmationBridge = asRecord(record.confirmationBridge);
  const dataBoundary = asRecord(record.dataBoundary);
  const diagnostics: ValidationDiagnostic[] = [];

  if (!isNonEmptyString(record.productId)) diagnostics.push(errorDiagnostic("WAGGLE_PRODUCT_INTEGRATION_PRODUCT_ID", "$.productId", "ProductIntegration productId must be a non-empty string."));
  if (!toolProvider || !isStringArray(toolProvider.allowedToolNamespaces)) diagnostics.push(errorDiagnostic("WAGGLE_PRODUCT_INTEGRATION_TOOL_NAMESPACE", "$.toolProvider.allowedToolNamespaces", "ProductIntegration must declare controlled tool namespaces."));
  if (confirmationBridge?.type !== "product_owned") diagnostics.push(errorDiagnostic("WAGGLE_PRODUCT_INTEGRATION_CONFIRMATION", "$.confirmationBridge.type", "Production ProductIntegration confirmation must be product_owned."));
  if (dataBoundary?.businessDatabaseOwner !== "product_backend") diagnostics.push(errorDiagnostic("WAGGLE_PRODUCT_BACKEND_OWNER", "$.dataBoundary.businessDatabaseOwner", "Product Backend must own business database."));
  if (dataBoundary?.finalBusinessWriteOwner !== "product_backend") diagnostics.push(errorDiagnostic("WAGGLE_FINAL_WRITE_OWNER", "$.dataBoundary.finalBusinessWriteOwner", "Product Backend must own final business writes."));
  if (dataBoundary?.productCredentialVisibility !== "tool_proxy_only") diagnostics.push(errorDiagnostic("WAGGLE_CREDENTIAL_BOUNDARY", "$.dataBoundary.productCredentialVisibility", "Product credentials must remain at Tool Proxy/Product Backend boundary."));
  if (dataBoundary?.waggleMayStoreBusinessObjects !== false) diagnostics.push(errorDiagnostic("WAGGLE_BUSINESS_OBJECT_STORAGE", "$.dataBoundary.waggleMayStoreBusinessObjects", "Waggle must not store product business objects."));

  return reportFromDiagnostics(diagnostics);
}

export function validateAgentPackageManifest(value: unknown): ValidationReport {
  const base = validateObject(value, "agent-package");
  if (!base.ok) return base;
  const record = asRecord(value);
  const policy = asRecord(record.policy);
  const permissions = asRecord(record.permissions);
  const toolManifest = asRecord(record.toolManifest);
  const hasLegacyPolicy = isRecord(record.policy);
  const diagnostics: ValidationDiagnostic[] = [];

  if (record.kind !== undefined && record.kind !== "AgentPackage") diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_KIND", "$.kind", "AgentPackage kind must be AgentPackage when provided."));
  if (!isNonEmptyString(record.packageId)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_ID", "$.packageId", "AgentPackage packageId must be a non-empty string."));
  if (!isNonEmptyString(record.version)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_VERSION", "$.version", "AgentPackage version must be a non-empty string."));
  if (hasForbiddenAgentPackageKey(record)) diagnostics.push(errorDiagnostic("WAGGLE_FORBIDDEN_AGENT_PACKAGE_PATTERN", "$", "AgentPackage must not use agentId/mode or allowedAgents/allowedModes."));
  if (!hasDeclaredTools(record, toolManifest)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_TOOLS", "$.tools", "AgentPackage must declare toolManifest.allowedTools or tools."));
  if (!hasDefaultDeny(policy, permissions)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_DEFAULT_DENY", "$.permissions.defaultToolDecision", "AgentPackage permissions must default to deny."));
  if (hasLegacyPolicy && policy.noSelfModification !== true) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_SELF_AUTH", "$.policy.noSelfModification", "AgentPackage must not self-modify or self-authorize."));
  if (hasLegacyPolicy && policy.requiresUserConfirmationForBusinessWrites !== true) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_CONFIRM_WRITES", "$.policy.requiresUserConfirmationForBusinessWrites", "Business writes must require product/user confirmation."));
  if (hasLegacyPolicy && policy.longTermMemoryWrites !== "proposal_only") diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_MEMORY", "$.policy.longTermMemoryWrites", "Long-term memory writes must be proposal_only."));
  if (!isRecord(record.memoryScope) && !isRecord(record.context)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_CONTEXT", "$.context", "AgentPackage must define memoryScope or context."));
  if (!hasDeclaredEvents(record)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_TRACE_EVENTS", "$.events", "AgentPackage must define traceEvents or events."));
  if (!Array.isArray(record.evals) || record.evals.length === 0) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_EVALS", "$.evals", "AgentPackage must include eval references."));

  return reportFromDiagnostics(diagnostics);
}

export function validateToolDefinition(value: unknown): ValidationReport {
  const base = validateObject(value, "tool-definition");
  if (!base.ok) return base;
  const record = asRecord(value);
  const diagnostics: ValidationDiagnostic[] = [];
  const name = typeof record.name === "string" ? record.name : "";
  const effect = typeof record.effect === "string" ? record.effect : "";
  const riskLevel = typeof record.riskLevel === "string" ? record.riskLevel : "";

  if (!isNonEmptyString(record.name)) diagnostics.push(errorDiagnostic("WAGGLE_TOOL_NAME", "$.name", "ToolDefinition name must be a non-empty string."));
  if (validateNoForbiddenToolPatterns(name).ok === false) diagnostics.push(errorDiagnostic("WAGGLE_FORBIDDEN_TOOL_PATTERN", "$.name", "Forbidden broad tool pattern detected."));
  if (record.toolProxyRequired !== true) diagnostics.push(errorDiagnostic("WAGGLE_TOOL_PROXY_REQUIRED", "$.toolProxyRequired", "All runtime tool calls must go through Tool Proxy."));
  if (record.directBusinessWrite !== false) diagnostics.push(errorDiagnostic("WAGGLE_TOOL_DIRECT_BUSINESS_WRITE", "$.directBusinessWrite", "ToolDefinition must not grant direct business writes by Agent."));
  if (requiresConfirmation(riskLevel, effect) && record.confirmationRequired !== true) diagnostics.push(errorDiagnostic("WAGGLE_TOOL_CONFIRMATION", "$.confirmationRequired", "High-risk, system, write, and destructive tools require confirmation."));
  if (requiresIdempotency(effect) && record.idempotencyRequired !== true) diagnostics.push(errorDiagnostic("WAGGLE_TOOL_IDEMPOTENCY", "$.idempotencyRequired", "Write, destructive, and system tools require idempotency."));

  return reportFromDiagnostics(diagnostics);
}

export function validateRunEvent(value: unknown): ValidationReport {
  if (!isRecord(value)) return errorReport("WAGGLE_EVENT_INVALID", "$", "RunEvent must be an object.");
  const diagnostics: ValidationDiagnostic[] = [];
  if (!isNonEmptyString(value.id)) diagnostics.push(errorDiagnostic("WAGGLE_EVENT_ID", "$.id", "RunEvent id must be a non-empty string."));
  if (!isNonEmptyString(value.runId)) diagnostics.push(errorDiagnostic("WAGGLE_EVENT_RUN_ID", "$.runId", "RunEvent runId must be a non-empty string."));
  if (!isNonEmptyString(value.sessionId)) diagnostics.push(errorDiagnostic("WAGGLE_EVENT_SESSION_ID", "$.sessionId", "RunEvent sessionId must be a non-empty string."));
  if (!Number.isInteger(value.sequence)) diagnostics.push(errorDiagnostic("WAGGLE_EVENT_SEQUENCE", "$.sequence", "RunEvent sequence must be an integer."));
  if (!isNonEmptyString(value.type)) diagnostics.push(errorDiagnostic("WAGGLE_EVENT_TYPE", "$.type", "RunEvent type must be a non-empty string."));
  if (!isNonEmptyString(value.timestamp)) diagnostics.push(errorDiagnostic("WAGGLE_EVENT_TIMESTAMP", "$.timestamp", "RunEvent timestamp must be a non-empty string."));
  if (!isRecord(value.payload)) diagnostics.push(errorDiagnostic("WAGGLE_EVENT_PAYLOAD", "$.payload", "RunEvent payload must be an object."));
  if (value.visibility !== "product" && value.visibility !== "dev_console" && value.visibility !== "internal") diagnostics.push(errorDiagnostic("WAGGLE_EVENT_VISIBILITY", "$.visibility", "RunEvent visibility must be product, dev_console, or internal."));
  return reportFromDiagnostics(diagnostics);
}

export function validateCreateProjectRunRequest(value: unknown): ValidationReport {
  const base = validateObject(value, "project-run-request");
  if (!base.ok) return base;
  const record = asRecord(value);
  const diagnostics: ValidationDiagnostic[] = [];

  if (!isNonEmptyString(record.projectId) && !isRecord(record.project)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_PROJECT_REF", "$", "Project-first run creation requires a Waggle projectId or inline project externalRef upsert request."));
  if (!isNonEmptyString(record.agentPackageId)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_PACKAGE_ID", "$.agentPackageId", "Project-first run creation requires agentPackageId."));
  if (!isNonEmptyString(record.actorRef)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_ACTOR", "$.actorRef", "Project-first run creation requires actorRef."));
  if (!isRecord(record.input)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_INPUT", "$.input", "Project-first run input must be an object payload."));
  if ("workspaceId" in record || "workspaceViewId" in record || "defaultWorkspaceId" in record) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_INTERNAL_WORKSPACE_ID", "$", "Ordinary SDK run creation must not send internal Workspace identifiers."));

  return reportFromDiagnostics(diagnostics);
}

export function validateCreateProjectRequest(value: unknown): ValidationReport {
  const base = validateObject(value, "project-request");
  if (!base.ok) return base;
  const record = asRecord(value);
  const diagnostics: ValidationDiagnostic[] = [];

  if (!isNonEmptyString(record.displayName)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_DISPLAY_NAME", "$.displayName", "Project creation requires displayName."));
  if (record.kind !== undefined && !isProjectKind(record.kind)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_KIND", "$.kind", "Project kind must be a supported Waggle Project kind."));
  if ("workspaceId" in record || "defaultWorkspaceId" in record || "workspaceViewId" in record) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_INTERNAL_WORKSPACE_ID", "$", "Ordinary SDK project creation must not send internal Workspace identifiers."));
  const topLevelSource = asRecord(record.source);
  const workspace = asRecord(record.workspace);
  const workspaceSource = asRecord(workspace.source);
  if (record.source !== undefined && !isProjectSource(topLevelSource)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SOURCE", "$.source", "Project source must be local_fs, object_store, product_api, or managed."));
  if (workspace.source !== undefined && !isProjectSource(workspaceSource)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_WORKSPACE_SOURCE", "$.workspace.source", "Project workspace source must be local_fs, object_store, product_api, or managed."));
  if (record.externalRef !== undefined && !isNonEmptyString(record.externalRef)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_EXTERNAL_REF", "$.externalRef", "Project externalRef must be a non-empty string when provided."));
  const external = asRecord(record.external);
  if (record.external !== undefined && !isRecord(record.external)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_EXTERNAL", "$.external", "Project external metadata must be an object."));
  if ((record.externalRef !== undefined || external.externalRef !== undefined) && !isNonEmptyString(external.provider)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_EXTERNAL_PROVIDER", "$.external.provider", "Project externalRef upsert requires external.provider."));

  return reportFromDiagnostics(diagnostics);
}

export function validateBusinessEffectProposal(value: unknown): ValidationReport {
  return hasLiteral(value, "kind", "business_effect_proposal") ? okReport() : errorReport("WAGGLE_PROPOSAL_INVALID", "$.kind", "BusinessEffectProposal kind must be business_effect_proposal.");
}

export function validateConfirmationResult(value: unknown): ValidationReport {
  return hasString(value, "decision") ? okReport() : errorReport("WAGGLE_CONFIRMATION_INVALID", "$.decision", "Confirmation result must include decision.");
}

export function validateRunPermissionBoundaryView(value: unknown): ValidationReport {
  return hasLiteral(value, "kind", "RunPermissionBoundary") && hasString(value, "boundaryId") && hasString(value, "runId")
    ? okReport()
    : errorReport("WAGGLE_RPB_INVALID", "$", "RunPermissionBoundaryView must include kind, boundaryId, and runId.");
}

export function validateNoDeprecatedBoundaryTerms(value: string): ValidationReport {
  return /CapabilityToken|RunPermissionSnapshot|BoundaryClaims|PermissionToken|ExecutionToken|AccessToken|RunToken/.test(value)
    ? errorReport("WAGGLE_DEPRECATED_BOUNDARY_TERM", "$", "Use RunPermissionBoundary terminology.")
    : okReport();
}

export function validateNoForbiddenAgentPackagePatterns(value: string): ValidationReport {
  return /allowedAgents|allowedModes|agentId\s*[:=]|mode\s*[:=]/.test(value)
    ? errorReport("WAGGLE_FORBIDDEN_AGENT_PACKAGE_PATTERN", "$", "AgentPackage must not use agentId/mode or allowedAgents/allowedModes.")
    : okReport();
}

export function validateNoForbiddenToolPatterns(value: string): ValidationReport {
  return /product\.api\.call|execute_anything|manage_everything|raw_sql|http\.fetch_any|arbitrary[_ -]?url[_ -]?fetch|fetch[_ -]?any[_ -]?url/i.test(value)
    ? errorReport("WAGGLE_FORBIDDEN_TOOL_PATTERN", "$", "Forbidden broad tool pattern detected.")
    : okReport();
}

function validateObject(value: unknown, codePrefix: string): ValidationReport {
  if (!isRecord(value)) return errorReport(`WAGGLE_${codePrefix.toUpperCase()}_NOT_OBJECT`, "$", "Expected an object manifest.");
  return okReport();
}

function hasString(value: unknown, key: string): boolean {
  return isRecord(value) && typeof value[key] === "string";
}

function hasLiteral(value: unknown, key: string, expected: string): boolean {
  return isRecord(value) && value[key] === expected;
}

function asRecord(value: unknown): Record<string, unknown> {
  return isRecord(value) ? value : {};
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(isNonEmptyString);
}

function hasForbiddenAgentPackageKey(value: Record<string, unknown>): boolean {
  return "agentId" in value || "mode" in value || "allowedAgents" in value || "allowedModes" in value;
}

function hasDeclaredTools(record: Record<string, unknown>, toolManifest: Record<string, unknown>): boolean {
  if (isStringArray(toolManifest.allowedTools) && toolManifest.allowedTools.length > 0) return true;
  return Array.isArray(record.tools) && record.tools.length > 0;
}

function hasDefaultDeny(policy: Record<string, unknown>, permissions: Record<string, unknown>): boolean {
  return policy.defaultDecision === "deny" || permissions.defaultToolDecision === "deny";
}

function hasDeclaredEvents(record: Record<string, unknown>): boolean {
  if (isStringArray(record.traceEvents) && record.traceEvents.length > 0) return true;
  return isRecord(record.events);
}

function requiresConfirmation(riskLevel: string, effect: string): boolean {
  return riskLevel === "high" || riskLevel === "critical" || riskLevel === "system" || effect === "write" || effect === "destructive" || effect === "system";
}

function requiresIdempotency(effect: string): boolean {
  return effect === "write" || effect === "destructive" || effect === "system";
}

function isProjectKind(value: unknown): boolean {
  return value === "coding_project" || value === "managed_project" || value === "document_project" || value === "case_project" || value === "generic_project";
}

function isProjectSource(value: Record<string, unknown>): boolean {
  if (value.type === "managed") return true;
  if (value.type === "local_fs") return isNonEmptyString(value.rootPath);
  if (value.type === "object_store" || value.type === "product_api") return isNonEmptyString(value.rootUri);
  return false;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorReport(code: string, path: string, message: string): ValidationReport {
  return { ok: false, diagnostics: [errorDiagnostic(code, path, message)] };
}

function errorDiagnostic(code: string, path: string, message: string): ValidationDiagnostic {
  return { level: "error", code, path, message };
}

function reportFromDiagnostics(diagnostics: ValidationDiagnostic[]): ValidationReport {
  return { ok: diagnostics.length === 0, diagnostics };
}

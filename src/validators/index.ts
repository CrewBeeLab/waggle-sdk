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
  if (hasForbiddenAgentPackageKey(record)) diagnostics.push(errorDiagnostic("WAGGLE_FORBIDDEN_AGENT_PACKAGE_PATTERN", "$", "AgentPackage must not use mode, entrypointId/memberId, or allowedAgents/allowedModes routing."));
  diagnostics.push(...validateAgentDefinitions(record, toolManifest));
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
  if (value.visibility !== "user" && value.visibility !== "developer" && value.visibility !== "audit" && value.visibility !== "product" && value.visibility !== "dev_console" && value.visibility !== "internal") diagnostics.push(errorDiagnostic("WAGGLE_EVENT_VISIBILITY", "$.visibility", "RunEvent visibility must be user, developer, audit, product, dev_console, or internal."));
  return reportFromDiagnostics(diagnostics);
}

export function validateCreateProjectRunRequest(value: unknown): ValidationReport {
  const base = validateObject(value, "project-run-request");
  if (!base.ok) return base;
  const record = asRecord(value);
  const diagnostics: ValidationDiagnostic[] = [];

  if (!isNonEmptyString(record.projectId) && !isRecord(record.project)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_PROJECT_REF", "$", "Project-first run creation requires a Waggle projectId or inline project externalRef upsert request."));
  if (record.agentPackageId !== undefined && !isNonEmptyString(record.agentPackageId)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_PACKAGE_ID", "$.agentPackageId", "agentPackageId must be a non-empty string when provided; omit it to let Control Plane resolve the default AgentPackage."));
  if (record.agentId !== undefined && !isNonEmptyString(record.agentId)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_AGENT_ID", "$.agentId", "agentId must be a non-empty package-scoped string when provided."));
  if (!isNonEmptyString(record.actorRef)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_ACTOR", "$.actorRef", "Project-first run creation requires actorRef."));
  if (!isRecord(record.input)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_INPUT", "$.input", "Project-first run input must be an object payload."));
  if ("workspaceId" in record || "workspaceViewId" in record || "defaultWorkspaceId" in record) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_INTERNAL_WORKSPACE_ID", "$", "Ordinary SDK run creation must not send internal Workspace identifiers."));
  if ("entrypointId" in record || "memberId" in record || "mode" in record) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_RUN_DEPRECATED_AGENT_ROUTING", "$", "RunRequest must use optional agentPackageId and package-scoped agentId, not entrypointId/memberId/mode."));

  return reportFromDiagnostics(diagnostics);
}

export function validateCreateProjectRequest(value: unknown): ValidationReport {
  const base = validateObject(value, "project-request");
  if (!base.ok) return base;
  const record = asRecord(value);
  const diagnostics: ValidationDiagnostic[] = [];

  if (!isNonEmptyString(record.displayName)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_DISPLAY_NAME", "$.displayName", "Project creation requires displayName."));
  if ("kind" in record || "source" in record || "projectType" in record || "workspace" in record) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_TYPELESS", "$", "Project creation must not send kind, source, projectType, or workspace source fields."));
  if ("workspaceId" in record || "defaultWorkspaceId" in record || "workspaceViewId" in record) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_INTERNAL_WORKSPACE_ID", "$", "Ordinary SDK project creation must not send internal Workspace identifiers."));
  if (record.filesystem !== undefined && !isProjectFilesystem(asRecord(record.filesystem))) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_FILESYSTEM", "$.filesystem", "Project filesystem must be process_local with rootRef or managed_workspace. Legacy host_local/sandbox_virtual are accepted for compatibility."));
  if (record.externalRef !== undefined && !isNonEmptyString(record.externalRef)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_EXTERNAL_REF", "$.externalRef", "Project externalRef must be a non-empty string when provided."));
  const external = asRecord(record.external);
  if (record.external !== undefined && !isRecord(record.external)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_EXTERNAL", "$.external", "Project external metadata must be an object."));
  if ((record.externalRef !== undefined || external.externalRef !== undefined) && !isNonEmptyString(external.provider)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_EXTERNAL_PROVIDER", "$.external.provider", "Project externalRef upsert requires external.provider."));

  return reportFromDiagnostics(diagnostics);
}

export function validatePublicProjectSessionView(value: unknown): ValidationReport {
  if (!isRecord(value)) return errorReport("WAGGLE_PROJECT_SESSION_INVALID", "$", "PublicProjectSessionView must be an object.");
  const diagnostics: ValidationDiagnostic[] = [];
  if (!isNonEmptyString(value.sessionId)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SESSION_ID", "$.sessionId", "Session response must include sessionId."));
  if (!isNonEmptyString(value.id)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SESSION_ID", "$.id", "Session response must include id."));
  if (!isNonEmptyString(value.updatedAt)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SESSION_UPDATED_AT", "$.updatedAt", "Session response must include updatedAt."));

  if (value.latestRunSummary !== undefined) {
    const summary = asRecord(value.latestRunSummary);
    const allowedStatuses = new Set(["idle", "running", "waiting_for_approval", "succeeded", "failed", "cancelled", "expired"]);
    if (!allowedStatuses.has(String(summary.status))) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SESSION_RUN_STATUS", "$.latestRunSummary.status", "Latest Run summary status must use the public Session Run vocabulary."));
    if (!isNonEmptyString(summary.updatedAt)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SESSION_RUN_UPDATED_AT", "$.latestRunSummary.updatedAt", "Latest Run summary must include updatedAt."));
    if (!Number.isInteger(summary.pendingConfirmationCount) || Number(summary.pendingConfirmationCount) < 0) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SESSION_PENDING_CONFIRMATIONS", "$.latestRunSummary.pendingConfirmationCount", "Latest Run summary pendingConfirmationCount must be a non-negative integer."));
    if (summary.status === "idle" && summary.runId !== undefined) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SESSION_IDLE_RUN_ID", "$.latestRunSummary.runId", "An idle Session with no Runs must not include runId."));
    if (summary.status !== "idle" && !isNonEmptyString(summary.runId)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SESSION_RUN_ID", "$.latestRunSummary.runId", "A non-idle latest Run summary must include runId."));
  }
  return reportFromDiagnostics(diagnostics);
}

export function validateProjectSessionsResponse(value: unknown): ValidationReport {
  if (!isRecord(value)) return errorReport("WAGGLE_PROJECT_SESSIONS_INVALID", "$", "ProjectSessionsResponse must be an object.");
  const diagnostics: ValidationDiagnostic[] = [];
  if (!isNonEmptyString(value.projectId)) diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SESSIONS_PROJECT_ID", "$.projectId", "Project Session list must include projectId."));
  if (!Array.isArray(value.sessions)) {
    diagnostics.push(errorDiagnostic("WAGGLE_PROJECT_SESSIONS_LIST", "$.sessions", "Project Session list must include a sessions array."));
  } else {
    value.sessions.forEach((session, index) => {
      for (const diagnostic of validatePublicProjectSessionView(session).diagnostics) {
        diagnostics.push({ ...diagnostic, path: `$.sessions[${index}]${diagnostic.path.slice(1)}` });
      }
    });
  }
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
  return /allowedAgents|allowedModes|entrypointId|publicEntryId|memberId|agentId\s*\+\s*mode|mode\s*[:=]/.test(value)
    ? errorReport("WAGGLE_FORBIDDEN_AGENT_PACKAGE_PATTERN", "$", "AgentPackage must not use mode, entrypointId/memberId, or allowedAgents/allowedModes routing.")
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
  return "mode" in value || "entrypointId" in value || "publicEntryId" in value || "memberId" in value || "allowedAgents" in value || "allowedModes" in value;
}

function validateAgentDefinitions(record: Record<string, unknown>, toolManifest: Record<string, unknown>): ValidationDiagnostic[] {
  const diagnostics: ValidationDiagnostic[] = [];
  const defaultAgentId = record.defaultAgentId;
  if (!isNonEmptyString(defaultAgentId)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_DEFAULT_AGENT", "$.defaultAgentId", "AgentPackage must declare defaultAgentId."));
  const agents = Array.isArray(record.agents) ? record.agents : undefined;
  if (agents === undefined || agents.length === 0) {
    diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_AGENTS", "$.agents", "AgentPackage must declare one or more AgentDefinition entries."));
    return diagnostics;
  }
  const ids = new Set<string>();
  const packageTools = new Set(readDeclaredToolNames(record, toolManifest));
  for (let index = 0; index < agents.length; index += 1) {
    const agent = asRecord(agents[index]);
    const path = `$.agents[${index}]`;
    const agentId = agent.agentId;
    if (!isNonEmptyString(agentId)) {
      diagnostics.push(errorDiagnostic("WAGGLE_AGENT_DEFINITION_ID", `${path}.agentId`, "AgentDefinition.agentId must be a non-empty package-scoped string."));
      continue;
    }
    if (ids.has(agentId)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_DEFINITION_DUPLICATE", `${path}.agentId`, `Duplicate AgentDefinition.agentId: ${agentId}.`));
    ids.add(agentId);
    if (!isNonEmptyString(agent.displayName)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_DEFINITION_DISPLAY_NAME", `${path}.displayName`, "AgentDefinition.displayName must be a non-empty string."));
    if (!isAgentRole(agent.role)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_DEFINITION_ROLE", `${path}.role`, "AgentDefinition.role must be a known role."));
    const runnable = asRecord(agent.runnable);
    if (agent.runnable !== undefined && typeof runnable.fromRunRequest !== "boolean") diagnostics.push(errorDiagnostic("WAGGLE_AGENT_DEFINITION_RUNNABLE", `${path}.runnable.fromRunRequest`, "AgentDefinition.runnable.fromRunRequest must be boolean when runnable is provided."));
    const policyOverlay = asRecord(agent.policyOverlay);
    for (const toolName of isStringArray(policyOverlay.allowedTools) ? policyOverlay.allowedTools : []) {
      if (!packageTools.has(toolName)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_POLICY_OVERLAY_EXCEEDS_PACKAGE", `${path}.policyOverlay.allowedTools`, `Agent policyOverlay.allowedTools exceeds package toolManifest/tools: ${toolName}.`));
    }
    const delegation = asRecord(agent.delegation);
    for (const delegatedAgentId of isStringArray(delegation.canDelegateTo) ? delegation.canDelegateTo : []) {
      if (!agents.some((candidate) => asRecord(candidate).agentId === delegatedAgentId)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_DELEGATION_UNKNOWN", `${path}.delegation.canDelegateTo`, `Delegation references unknown agentId: ${delegatedAgentId}.`));
    }
    for (const delegatorAgentId of isStringArray(delegation.canBeDelegatedBy) ? delegation.canBeDelegatedBy : []) {
      if (!agents.some((candidate) => asRecord(candidate).agentId === delegatorAgentId)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_DELEGATION_UNKNOWN", `${path}.delegation.canBeDelegatedBy`, `Delegation references unknown agentId: ${delegatorAgentId}.`));
    }
  }
  if (isNonEmptyString(defaultAgentId)) {
    if (!ids.has(defaultAgentId)) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_DEFAULT_AGENT", "$.defaultAgentId", `defaultAgentId does not reference an AgentDefinition: ${defaultAgentId}.`));
    const defaultAgent = agents.map(asRecord).find((agent) => agent.agentId === defaultAgentId);
    const defaultRunnable = asRecord(defaultAgent?.runnable).fromRunRequest;
    if (defaultAgent !== undefined && defaultRunnable !== true) diagnostics.push(errorDiagnostic("WAGGLE_AGENT_PACKAGE_DEFAULT_AGENT_RUNNABLE", "$.defaultAgentId", `defaultAgentId must reference an agent with runnable.fromRunRequest=true: ${defaultAgentId}.`));
  }
  return diagnostics;
}

function readDeclaredToolNames(record: Record<string, unknown>, toolManifest: Record<string, unknown>): readonly string[] {
  const manifestTools = isStringArray(toolManifest.allowedTools) ? toolManifest.allowedTools : [];
  const documentTools = Array.isArray(record.tools) ? record.tools.map((tool) => asRecord(tool).name).filter(isNonEmptyString) : [];
  return [...manifestTools, ...documentTools];
}

function isAgentRole(value: unknown): boolean {
  return value === "lead" || value === "planner" || value === "executor" || value === "reviewer" || value === "researcher" || value === "critic" || value === "assistant" || value === "custom";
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

function isProjectFilesystem(value: Record<string, unknown>): boolean {
  if (value.driver === "managed_workspace" || value.driver === "sandbox_virtual") return true;
  if (value.driver === "process_local" || value.driver === "host_local") return isNonEmptyString(value.rootRef);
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

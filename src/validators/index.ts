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
  return validateObjectWithSchemaVersion(value, "waggle.product-integration.v0.7", "product-integration");
}

export function validateAgentPackageManifest(value: unknown): ValidationReport {
  return validateObjectWithSchemaVersion(value, "waggle.agent-package.v0.7", "agent-package");
}

export function validateToolDefinition(value: unknown): ValidationReport {
  return validateObjectWithSchemaVersion(value, "waggle.tool.v0.7", "tool-definition");
}

export function validateRunEvent(value: unknown): ValidationReport {
  return hasString(value, "type") && hasString(value, "runId") ? okReport() : errorReport("WAGGLE_EVENT_INVALID", "$", "RunEvent must include type and runId.");
}

export function validateBusinessEffectProposal(value: unknown): ValidationReport {
  return hasLiteral(value, "kind", "business_effect_proposal") ? okReport() : errorReport("WAGGLE_PROPOSAL_INVALID", "$.kind", "BusinessEffectProposal kind must be business_effect_proposal.");
}

export function validateConfirmationResult(value: unknown): ValidationReport {
  return hasString(value, "decision") ? okReport() : errorReport("WAGGLE_CONFIRMATION_INVALID", "$.decision", "Confirmation result must include decision.");
}

export function validateRunPermissionBoundaryView(value: unknown): ValidationReport {
  return hasString(value, "id") && hasString(value, "runId") ? okReport() : errorReport("WAGGLE_RPB_INVALID", "$", "RunPermissionBoundaryView must include id and runId.");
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
  return /product\.api\.call|execute_anything|manage_everything|raw_sql/.test(value)
    ? errorReport("WAGGLE_FORBIDDEN_TOOL_PATTERN", "$", "Forbidden broad tool pattern detected.")
    : okReport();
}

function validateObjectWithSchemaVersion(value: unknown, schemaVersion: string, codePrefix: string): ValidationReport {
  if (!isRecord(value)) return errorReport(`WAGGLE_${codePrefix.toUpperCase()}_NOT_OBJECT`, "$", "Expected an object manifest.");
  if (value.schemaVersion !== schemaVersion) return errorReport(`WAGGLE_${codePrefix.toUpperCase()}_SCHEMA_VERSION`, "$.schemaVersion", `Expected schemaVersion ${schemaVersion}.`);
  return okReport();
}

function hasString(value: unknown, key: string): boolean {
  return isRecord(value) && typeof value[key] === "string";
}

function hasLiteral(value: unknown, key: string, expected: string): boolean {
  return isRecord(value) && value[key] === expected;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function errorReport(code: string, path: string, message: string): ValidationReport {
  return { ok: false, diagnostics: [{ level: "error", code, path, message }] };
}

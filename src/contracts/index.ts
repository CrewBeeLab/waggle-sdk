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

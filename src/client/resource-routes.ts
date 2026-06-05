export type WaggleClientRouteMethod = "GET" | "POST" | "PATCH";

export interface WaggleClientResourceRoute {
  readonly method: WaggleClientRouteMethod;
  readonly path: string;
  readonly resource: string;
}

export const waggleClientResourceRoutes = [
  { method: "GET", path: "/waggle/v1/health", resource: "health.get" },
  { method: "GET", path: "/waggle/v1/client/bootstrap", resource: "client.bootstrap" },
  { method: "GET", path: "/waggle/v1/client/compatibility", resource: "client.compatibility" },
  { method: "GET", path: "/waggle/v1/callback-deliveries", resource: "callbacks.listDeliveries" },
  { method: "POST", path: "/waggle/v1/callback-deliveries/deliver-next", resource: "callbacks.deliverNext" },
  { method: "GET", path: "/waggle/v1/compatibility", resource: "compatibility.get" },
  { method: "GET", path: "/waggle/v1/protocol", resource: "protocol.get" },
  { method: "GET", path: "/waggle/v1/openapi.json", resource: "protocol.openapi" },
  { method: "GET", path: "/waggle/v1/schemas/{schemaName}.json", resource: "protocol.schema" },

  { method: "GET", path: "/waggle/v1/projects", resource: "projects.list" },
  { method: "POST", path: "/waggle/v1/projects", resource: "projects.create" },
  { method: "POST", path: "/waggle/v1/projects:upsert", resource: "projects.upsert" },
  { method: "GET", path: "/waggle/v1/projects/{projectId}", resource: "projects.get" },
  { method: "PATCH", path: "/waggle/v1/projects/{projectId}", resource: "projects.patch" },
  { method: "POST", path: "/waggle/v1/projects/{projectId}/archive", resource: "projects.archive" },
  { method: "GET", path: "/waggle/v1/projects/{projectId}/agent-packages", resource: "projects.agentPackages" },
  { method: "POST", path: "/waggle/v1/projects/{projectId}/sessions", resource: "projects.createSession" },
  { method: "GET", path: "/waggle/v1/projects/{projectId}/sessions/{sessionId}", resource: "projects.getSession" },
  { method: "POST", path: "/waggle/v1/projects/{projectId}/sessions/{sessionId}/close", resource: "projects.closeSession" },
  { method: "POST", path: "/waggle/v1/projects/{projectId}/runs", resource: "projects.createRun" },

  { method: "POST", path: "/waggle/v1/product-integrations", resource: "productIntegrations.create" },
  { method: "GET", path: "/waggle/v1/product-integrations", resource: "productIntegrations.list" },
  { method: "GET", path: "/waggle/v1/product-integrations/{productId}", resource: "productIntegrations.get" },
  { method: "POST", path: "/waggle/v1/product-integrations/{productId}/verify", resource: "productIntegrations.verify" },
  { method: "POST", path: "/waggle/v1/product-integrations/{productId}/disable", resource: "productIntegrations.disable" },

  { method: "POST", path: "/waggle/v1/packages", resource: "agentPackages.create" },
  { method: "GET", path: "/waggle/v1/packages", resource: "agentPackages.list" },
  { method: "GET", path: "/waggle/v1/packages/{packageId}", resource: "agentPackages.get" },
  { method: "POST", path: "/waggle/v1/packages/{packageId}/versions", resource: "agentPackages.createVersion" },
  { method: "POST", path: "/waggle/v1/packages/{packageId}/versions/{version}/validate", resource: "agentPackages.validateVersion" },
  { method: "POST", path: "/waggle/v1/packages/{packageId}/versions/{version}/eval", resource: "agentPackages.runEval" },
  { method: "POST", path: "/waggle/v1/packages/{packageId}/versions/{version}/release", resource: "agentPackages.release" },
  { method: "POST", path: "/waggle/v1/packages/{packageId}/versions/{version}/rollback", resource: "agentPackages.rollback" },
  { method: "POST", path: "/waggle/v1/packages/{packageId}/versions/{version}/deprecate", resource: "agentPackages.deprecate" },

  { method: "GET", path: "/waggle/v1/tools", resource: "tools.list" },
  { method: "GET", path: "/waggle/v1/tools/{toolName}", resource: "tools.get" },
  { method: "POST", path: "/waggle/v1/tools/validate", resource: "tools.validate" },
  { method: "POST", path: "/waggle/v1/tools/explain-permission", resource: "tools.explainPermission" },

  { method: "POST", path: "/waggle/v1/sessions", resource: "sessions.create" },
  { method: "GET", path: "/waggle/v1/sessions/{sessionId}", resource: "sessions.get" },
  { method: "PATCH", path: "/waggle/v1/sessions/{sessionId}", resource: "sessions.update" },
  { method: "GET", path: "/waggle/v1/sessions/{sessionId}/messages", resource: "sessions.messages" },
  { method: "GET", path: "/waggle/v1/sessions/{sessionId}/summary", resource: "sessions.summary" },
  { method: "GET", path: "/waggle/v1/sessions/{sessionId}/environment", resource: "sessions.environment" },
  { method: "GET", path: "/waggle/v1/sessions/{sessionId}/runs", resource: "sessions.runs" },
  { method: "GET", path: "/waggle/v1/sessions/{sessionId}/session-world", resource: "sessions.sessionWorld" },
  { method: "POST", path: "/waggle/v1/sessions/{sessionId}/compact", resource: "sessions.compact" },
  { method: "POST", path: "/waggle/v1/sessions/{sessionId}/close", resource: "sessions.close" },
  { method: "POST", path: "/waggle/v1/sessions/{sessionId}/runs", resource: "runs.createForSession" },

  { method: "POST", path: "/waggle/v1/runs", resource: "runs.create" },
  { method: "GET", path: "/waggle/v1/runs/{runId}", resource: "runs.get" },
  { method: "POST", path: "/waggle/v1/runs/{runId}/cancel", resource: "runs.cancel" },
  { method: "POST", path: "/waggle/v1/runs/{runId}/execute", resource: "runs.execute" },
  { method: "GET", path: "/waggle/v1/runs/{runId}/events", resource: "runs.events" },
  { method: "GET", path: "/waggle/v1/runs/{runId}/events:stream", resource: "runs.eventStreamCanonical" },
  { method: "GET", path: "/waggle/v1/runs/{runId}/events/stream", resource: "runs.eventStream" },
  { method: "GET", path: "/waggle/v1/runs/{runId}/trace", resource: "runs.trace" },
  { method: "GET", path: "/waggle/v1/runs/{runId}/audit", resource: "runs.audit" },
  { method: "GET", path: "/waggle/v1/runs/{runId}/tool-calls", resource: "runs.toolCalls" },
  { method: "GET", path: "/waggle/v1/runs/{runId}/permission-decisions", resource: "runs.permissionDecisions" },
  { method: "GET", path: "/waggle/v1/runs/{runId}/permissions", resource: "runs.permissions" },
  { method: "POST", path: "/waggle/v1/runs/{runId}/permissions/explain", resource: "runs.explainPermission" },
  { method: "GET", path: "/waggle/v1/runs/{runId}/run-permission-boundary", resource: "runs.runPermissionBoundary" },
  { method: "POST", path: "/waggle/v1/runs/{runId}/confirm", resource: "runs.confirm" },
  { method: "GET", path: "/waggle/v1/runs/{runId}/confirmations", resource: "runs.confirmations" },
  { method: "POST", path: "/waggle/v1/runs/{runId}/confirmations", resource: "runs.confirmLegacy" },
  { method: "POST", path: "/waggle/v1/runs/{runId}/confirmations/{confirmationId}/decide", resource: "runs.decideConfirmation" },
  { method: "GET", path: "/waggle/v1/confirmations/{confirmationId}", resource: "confirmations.get" },
  { method: "POST", path: "/waggle/v1/confirmations/{confirmationId}/decide", resource: "confirmations.decide" },

  { method: "POST", path: "/waggle/v1/explain/permission", resource: "explain.permission" },
  { method: "POST", path: "/waggle/v1/explain/run-permission-boundary", resource: "explain.runPermissionBoundary" },
  { method: "POST", path: "/waggle/v1/explain/sandbox", resource: "explain.sandbox" },
  { method: "POST", path: "/waggle/v1/explain/scheduler", resource: "explain.scheduler" },
  { method: "POST", path: "/waggle/v1/explain/session-world", resource: "explain.sessionWorld" },
  { method: "POST", path: "/waggle/v1/explain/tool-call", resource: "explain.toolCall" }
] as const satisfies readonly WaggleClientResourceRoute[];

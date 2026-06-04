export const schemaRegistry = {
  productIntegration: { contract: "ProductIntegrationManifest", schemaName: "ProductIntegrationManifest" },
  project: { contract: "PublicProjectView", schemaName: "Project" },
  projectRunRequest: { contract: "CreateProjectRunRequest", schemaName: "CreateProjectRunRequest" },
  projectRunResponse: { contract: "ProjectRunResponse", schemaName: "ProjectRunResponse" },
  agentPackage: { contract: "AgentPackageManifest", schemaName: "AgentPackageManifest" },
  toolDefinition: { contract: "ToolDefinition", schemaName: "ToolDefinition" },
  runPermissionBoundaryView: { contract: "RunPermissionBoundaryView", schemaName: "RunPermissionBoundary" },
  businessEffectProposal: { contract: "BusinessEffectProposal", schemaName: "BusinessEffectProposal" },
  confirmationResult: { contract: "ConfirmationResult", schemaName: "ConfirmationResult" },
  runEvent: { contract: "RunEvent", schemaName: "RunTraceEvent" }
} as const;

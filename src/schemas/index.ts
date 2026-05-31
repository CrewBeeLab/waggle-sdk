export const schemaRegistry = {
  productIntegration: { contract: "ProductIntegrationManifest", schemaName: "ProductIntegrationManifest" },
  agentPackage: { contract: "AgentPackageManifest", schemaName: "AgentPackageManifest" },
  toolDefinition: { contract: "ToolDefinition", schemaName: "ToolDefinition" },
  runPermissionBoundaryView: { contract: "RunPermissionBoundaryView", schemaName: "RunPermissionBoundary" },
  businessEffectProposal: { contract: "BusinessEffectProposal", schemaName: "BusinessEffectProposal" },
  confirmationResult: { contract: "ConfirmationResult", schemaName: "ConfirmationResult" },
  runEvent: { contract: "RunEvent", schemaName: "RunTraceEvent" }
} as const;

export const schemaRegistry = {
  productIntegration: { contract: "ProductIntegrationManifest" },
  agentPackage: { contract: "AgentPackageManifest" },
  toolDefinition: { contract: "ToolDefinition" },
  runPermissionBoundaryView: { contract: "RunPermissionBoundaryView" },
  businessEffectProposal: { contract: "BusinessEffectProposal" },
  runEvent: { contract: "RunEvent" }
} as const;

export const schemaRegistry = {
  productIntegration: { contract: "ProductIntegrationManifest", schemaName: "ProductIntegrationManifest" },
  project: { contract: "PublicProjectView", schemaName: "Project" },
  projectArtifact: { contract: "ProjectArtifactView", schemaName: "ProjectArtifactView" },
  projectArtifacts: { contract: "ProjectArtifactsResponse", schemaName: "ProjectArtifactsResponse" },
  projectSession: { contract: "PublicProjectSessionView", schemaName: "PublicProjectSessionView" },
  projectSessions: { contract: "ProjectSessionsResponse", schemaName: "ProjectSessionsResponse" },
  projectRunRequest: { contract: "CreateProjectRunRequest", schemaName: "CreateProjectRunRequest" },
  projectRunResponse: { contract: "ProjectRunResponse", schemaName: "ProjectRunResponse" },
  agentPackage: { contract: "AgentPackageManifest", schemaName: "AgentPackageManifest" },
  agentRun: { contract: "AgentRunRecord", schemaName: "AgentRunRecord" },
  toolDefinition: { contract: "ToolDefinition", schemaName: "ToolDefinition" },
  runPermissionBoundaryView: { contract: "RunPermissionBoundaryView", schemaName: "RunPermissionBoundary" },
  businessEffectProposal: { contract: "BusinessEffectProposal", schemaName: "BusinessEffectProposal" },
  confirmationResult: { contract: "ConfirmationResult", schemaName: "ConfirmationResult" },
  runEvent: { contract: "RunEvent", schemaName: "RunEvent" }
} as const;

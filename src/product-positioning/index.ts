export const waggleProductPositioning = {
  version: "0.7",
  category: ["Governed Agent Runtime", "Agent Control Plane", "Product-native Agent Harness"],
  positioning: "Waggle is a governed Agent Harness that runs product-specific AgentPackages within explicit RunPermissionBoundaries.",
  slogan: "Agent power, product control.",
  publicSdkBoundary: [
    "typed client APIs",
    "public contracts and schema descriptors",
    "validators and diagnostics",
    "events, webhooks, and tool-provider helpers",
    "testing utilities"
  ],
  sdkNonGoals: [
    "run agents",
    "enforce final permissions locally",
    "replace Tool Proxy",
    "replace Product Backend",
    "import Waggle core",
    "hold product service credentials"
  ],
  governancePrinciples: [
    "RunPermissionBoundary is the only formal per-run execution boundary",
    "Product Backend owns business data and final business writes",
    "Tool Proxy is the only tool-call exit",
    "ProductIntegration is separate from AgentPackage",
    "runtime is execution mechanics, not governance control plane",
    "governance-first, not automation-first"
  ]
} as const;

export const forbiddenBoundaryTerms = [
  ["Capability", "Token"].join(""),
  ["Run", "Permission", "Snapshot"].join(""),
  ["Boundary", "Claims"].join(""),
  ["Permission", "Token"].join(""),
  ["Execution", "Token"].join(""),
  ["Access", "Token"].join(""),
  ["Run", "Token"].join("")
] as const;

export const forbiddenAgentPackagePatterns = ["mode", "entrypointId", "publicEntryId", "memberId", "allowedAgents", "allowedModes", "agentId + mode routing"] as const;

export const forbiddenToolPatterns = ["product.api.call", "execute_anything", "manage_everything", "raw_sql", "http.fetch_any", "arbitrary_url_fetch"] as const;

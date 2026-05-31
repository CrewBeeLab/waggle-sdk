import type { AgentPackageManifest, ProductIntegrationManifest, ToolDefinition } from "../contracts/index.js";
import { createToolProvider, type ToolDefinition as ProviderToolDefinition } from "../tool-provider/index.js";
import { validateAgentPackageManifest, validateProductIntegrationManifest, validateToolDefinition, type ValidationReport } from "../validators/index.js";

export function expectValidManifest(manifest: ProductIntegrationManifest | AgentPackageManifest | ToolDefinition): ValidationReport {
  const report = selectManifestValidator(manifest);
  if (!report.ok) throw new Error(`Expected valid Waggle manifest: ${report.diagnostics.map((diagnostic) => diagnostic.code).join(", ")}`);
  return report;
}

export function expectToolProviderContract(tools: readonly ProviderToolDefinition[]): void {
  const provider = createToolProvider(tools, { serviceToken: "test-token" });
  for (const tool of tools) {
    if (provider.getTool(tool.name) !== tool) throw new Error(`ToolProvider did not register ${tool.name}`);
  }
  if (!provider.verifyRequest(new Headers({ authorization: "Bearer test-token" }))) throw new Error("ToolProvider service-token verification failed.");
}

function selectManifestValidator(manifest: ProductIntegrationManifest | AgentPackageManifest | ToolDefinition): ValidationReport {
  if ("productId" in manifest && "toolProvider" in manifest) return validateProductIntegrationManifest(manifest);
  if ("packageId" in manifest && "runtime" in manifest) return validateAgentPackageManifest(manifest);
  return validateToolDefinition(manifest);
}

import type { AgentPackageManifest, ProductIntegrationManifest, ToolDefinition } from "../contracts/index.js";
import { createToolProvider, type ToolDefinition as ProviderToolDefinition } from "../tool-provider/index.js";
import { validateAgentPackageManifest, validateProductIntegrationManifest, validateToolDefinition, type ValidationReport } from "../validators/index.js";

export function expectValidManifest(manifest: ProductIntegrationManifest | AgentPackageManifest | ToolDefinition): ValidationReport {
  const report = selectManifestValidator(manifest);
  if (!report.ok) throw new Error(`Expected valid Waggle manifest: ${report.diagnostics.map((diagnostic) => diagnostic.code).join(", ")}`);
  return report;
}

export interface ToolProviderContractExpectation {
  toAcceptValidSignedRequest(): Promise<void>;
  toRejectUnsignedRequest(): Promise<void>;
}

export function expectToolProviderContract(tools: readonly ProviderToolDefinition[]): ToolProviderContractExpectation {
  const provider = createToolProvider(tools, { serviceToken: "test-token" });
  for (const tool of tools) {
    if (provider.getTool(tool.name) !== tool) throw new Error(`ToolProvider did not register ${tool.name}`);
  }
  if (!provider.verifyRequest(new Headers({ authorization: "Bearer test-token" }))) throw new Error("ToolProvider service-token verification failed.");
  return {
    async toAcceptValidSignedRequest() {
      const tool = tools[0];
      if (tool === undefined) throw new Error("Expected at least one tool for ToolProvider contract request test.");
      const result = await provider.handleRequest({
        headers: new Headers({ authorization: "Bearer test-token" }),
        body: JSON.stringify({
          kind: "waggle.product_tool_call",
          productId: "sample-product",
          projectId: "project_sample_1",
          runId: "run_1",
          sessionId: "session_1",
          workspaceId: "workspace_1",
          actorUserId: "user_1",
          toolCallId: "tool_call_1",
          toolName: tool.name,
          input: {},
          idempotencyKey: "idem_1"
        })
      });
      if (result.status !== "ok" && result.status !== "ask" && result.status !== "deny") throw new Error(`Expected signed ToolProvider request to be handled, got ${result.status}`);
    },
    async toRejectUnsignedRequest() {
      const tool = tools[0];
      if (tool === undefined) throw new Error("Expected at least one tool for ToolProvider contract request test.");
      const result = await provider.handleRequest({
        headers: new Headers(),
        body: JSON.stringify({ kind: "waggle.product_tool_call", runId: "run_1", sessionId: "session_1", workspaceId: "workspace_1", actorUserId: "user_1", toolName: tool.name, input: {} })
      });
      if (result.status !== "deny" || result.reason !== "tool_provider_request_unauthorized") throw new Error("Expected unsigned ToolProvider request to be rejected.");
    }
  };
}

function selectManifestValidator(manifest: ProductIntegrationManifest | AgentPackageManifest | ToolDefinition): ValidationReport {
  if ("productId" in manifest && "toolProvider" in manifest) return validateProductIntegrationManifest(manifest);
  if ("packageId" in manifest && "runtime" in manifest) return validateAgentPackageManifest(manifest);
  return validateToolDefinition(manifest);
}

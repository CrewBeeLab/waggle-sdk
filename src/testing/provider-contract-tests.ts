import type { ProviderBundle, ProviderCapabilityResolvePayload } from "../contracts/index.js";
import type { ProviderServer } from "../provider/index.js";

export interface ProviderContractTestResult {
  readonly status: "passed" | "failed";
  readonly checks: readonly { readonly name: string; readonly status: "passed" | "failed"; readonly message: string }[];
  readonly errors: readonly string[];
}

export async function runProviderContractTests(provider: ProviderServer | ProviderBundle): Promise<ProviderContractTestResult> {
  const bundle = "bundle" in provider ? provider.bundle : provider;
  const checks = [
    check("provider_bundle_schema", bundle.schemaVersion === "waggle.provider-bundle.v0.2", "ProviderBundle uses waggle.provider-bundle.v0.2"),
    check("provider_transport_http", bundle.transport.protocol === "http", "Provider transport is HTTP Provider Protocol"),
    check("provider_has_catalog", hasCatalog(bundle), "ProviderBundle declares at least one catalog capability"),
    check("provider_no_forbidden_tools", noForbiddenTools(bundle), "ProviderBundle does not expose arbitrary API/SQL/URL proxy tools")
  ];
  if ("resolveCapabilities" in provider) {
    const payload: ProviderCapabilityResolvePayload = {
      project: { projectId: "prj_contract" },
      run: { runId: "run_contract", agentPackageId: "pkg_contract", actorRef: "user:contract" },
      packageRequirements: { agentPackageId: "pkg_contract", version: "0.0.0", requiredTools: bundle.capabilities.tools?.slice(0, 1).map((tool) => tool.name) ?? [] },
      boundaryDraft: { confirmationOwner: "product", directMode: false, productMode: true }
    };
    const resolved = await provider.resolveCapabilities({}, payload);
    checks.push(check("capabilities_resolve_catalog_subset", (resolved.enabledTools ?? []).every((tool) => bundle.capabilities.tools?.some((definition) => definition.name === tool)), "capabilities.resolve returns only catalog tools"));
  }
  const errors = checks.filter((item) => item.status === "failed").map((item) => item.message);
  return { status: errors.length === 0 ? "passed" : "failed", checks, errors };
}

export function createMockWaggleProviderClient() {
  const calls: unknown[] = [];
  return { calls, async invoke(input: unknown) { calls.push(input); return { status: "ok", output: {} }; } };
}

function check(name: string, passed: boolean, message: string) { return { name, status: passed ? "passed" as const : "failed" as const, message }; }
function hasCatalog(bundle: ProviderBundle): boolean { return (bundle.capabilities.tools?.length ?? 0) > 0 || (bundle.capabilities.contexts?.length ?? 0) > 0 || (bundle.capabilities.callbacks?.length ?? 0) > 0 || (bundle.capabilities.confirmations?.length ?? 0) > 0; }
function noForbiddenTools(bundle: ProviderBundle): boolean { return (bundle.capabilities.tools ?? []).every((tool) => !/product\.api\.call|execute_anything|manage_everything|raw_sql|http\.fetch|url\.fetch|db\.query/i.test(tool.name)); }

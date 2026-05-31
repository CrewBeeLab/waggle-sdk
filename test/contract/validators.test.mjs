import test from "node:test";
import assert from "node:assert/strict";

import {
  validateAgentPackageManifest,
  validateNoDeprecatedBoundaryTerms,
  validateNoForbiddenAgentPackagePatterns,
  validateNoForbiddenToolPatterns,
  validateProductIntegrationManifest,
  validateToolDefinition,
} from "../../dist/validators/index.js";

test("manifest validators enforce v0.7 schemaVersion preflight", () => {
  assert.equal(validateProductIntegrationManifest({ schemaVersion: "waggle.product-integration.v0.7" }).ok, true);
  assert.equal(validateAgentPackageManifest({ schemaVersion: "waggle.agent-package.v0.7" }).ok, true);
  assert.equal(validateToolDefinition({ schemaVersion: "waggle.tool.v0.7" }).ok, true);
});

test("regression validators block deprecated or forbidden public patterns", () => {
  assert.equal(validateNoDeprecatedBoundaryTerms("CapabilityToken").ok, false);
  assert.equal(validateNoForbiddenAgentPackagePatterns("allowedAgents: []").ok, false);
  assert.equal(validateNoForbiddenToolPatterns("execute_anything").ok, false);
});

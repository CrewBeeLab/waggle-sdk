import assert from "node:assert/strict";
import { createHmac } from "node:crypto";
import test from "node:test";

import { createHttpProviderRouter } from "../../dist/provider-http/index.js";
import { createProviderServer, defineProviderBundle } from "../../dist/provider/index.js";

test("HTTP Provider router verifies canonical Waggle HMAC requests", async () => {
  const provider = createProviderServer({
    bundle: defineProviderBundle({
      schemaVersion: "waggle.provider-bundle.v0.2",
      providerId: "provider-test",
      version: "0.1.0",
      displayName: "Provider Test",
      transport: { protocol: "http", auth: { mode: "hmac", credentialScope: "provider_transport_only" } },
      capabilities: {},
      compatibility: { waggleProtocol: "waggle.v1", providerSchema: "waggle.provider-bundle.v0.2" }
    })
  });
  const router = createHttpProviderRouter(provider, { auth: { mode: "hmac", secret: "provider-hmac-secret" } });
  const body = JSON.stringify({
    requestId: "preq_1",
    providerId: "provider-test",
    providerInstallationId: "pinst_1",
    runRef: { projectId: "prj_1", runId: "run_1" },
    sentAt: "2026-06-08T00:00:00.000Z",
    protocolVersion: "waggle.provider.v0.2",
    payload: { project: { projectId: "prj_1" }, run: { runId: "run_1", agentPackageId: "pkg_1", actorRef: "user_1" }, packageRequirements: { agentPackageId: "pkg_1", version: "0.1.0" }, boundaryDraft: { confirmationOwner: "waggle", directMode: true, productMode: false } },
    signature: { mode: "hmac" }
  });
  const timestamp = "2026-06-08T00:00:00.000Z";
  const path = "/waggle-provider/v1/capabilities/resolve";
  const signature = `sha256=${createHmac("sha256", "provider-hmac-secret").update(`${timestamp}.POST.${path}.${body}`).digest("hex")}`;

  const response = await router.fetch({ method: "POST", url: `https://provider.test${path}`, headers: { "x-waggle-timestamp": timestamp, "x-waggle-signature": signature }, text: async () => body });

  assert.equal(response.status, 200);
  assert.equal(JSON.parse(response.body).status, "ok");
});

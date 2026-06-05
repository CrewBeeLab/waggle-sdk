import { sdkCompatibility } from "../internal/compatibility.js";
import { schemaRegistry } from "../schemas/index.js";
import { waggleClientResourceRoutes } from "../client/resource-routes.js";

export const generatedProtocolArtifacts = {
  source: "waggle/packages/protocol",
  apiVersion: "waggle.v1",
  protocolVersion: "waggle.v1alpha7",
  generatedFromProtocolSha: sdkCompatibility.generatedFromProtocolSha,
  schemas: schemaRegistry,
  routes: waggleClientResourceRoutes,
} as const;

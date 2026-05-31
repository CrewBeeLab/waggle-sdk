import { sdkCompatibility } from "../internal/compatibility.js";

export const generatedProtocolArtifacts = {
  source: "waggle/packages/protocol",
  apiVersion: "waggle.v1",
  protocolVersion: "waggle.v1alpha7",
  generatedFromProtocolSha: sdkCompatibility.generatedFromProtocolSha,
  generationMode: "contract_skeleton",
} as const;

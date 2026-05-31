export { createWaggleClient } from "./client/index.js";
export * from "./contracts/index.js";
export * from "./errors/index.js";
export * from "./product-positioning/index.js";

export const sdkCompatibility = {
  sdkVersion: "0.7.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "TBD",
} as const;

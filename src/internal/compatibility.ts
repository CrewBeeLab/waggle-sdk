export const sdkCompatibility = {
  sdkVersion: "0.7.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "c447db62268ffa03508303902af6642d4ccc3db38f9a351cb0db0eafedae28be",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

export const sdkCompatibility = {
  sdkVersion: "0.7.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "601337e7bbd7d0992b15fde18525cc441b7d0939defaf3e40dea09c924dc1e83",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

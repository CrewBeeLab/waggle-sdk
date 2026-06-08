export const sdkCompatibility = {
  sdkVersion: "0.8.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "e6d2fbd841c5ee41b1116b3fec688a0ef53eb98068325996a954f5abf9251da7",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

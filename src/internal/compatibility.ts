export const sdkCompatibility = {
  sdkVersion: "0.8.21",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "5283000dc4c27179ee5b4f9beb3baddfacb3e5700662b9e4bbb5cf703124ae7d",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

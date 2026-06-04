export const sdkCompatibility = {
  sdkVersion: "0.7.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "e5aa5e9a13b46d3e3d2669ed9908e475c6ec8372766f23e8ee2e24bfe23c8e68",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

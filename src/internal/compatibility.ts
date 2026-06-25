export const sdkCompatibility = {
  sdkVersion: "0.8.6",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "f2d0aaa52c45b8cd0ef78a6b5e192b88e01707d829c2bfb4b5b0b0b77001aa19",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

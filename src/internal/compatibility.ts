export const sdkCompatibility = {
  sdkVersion: "0.8.1",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "1907a49553a657567ddb8a18edea06aad86f27506cecc26e4a7e771659c3d02e",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

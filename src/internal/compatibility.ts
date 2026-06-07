export const sdkCompatibility = {
  sdkVersion: "0.8.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "5b0653f2f5611e77f5b886d26dee0f95a3941e70360d6bec0da73e7597ba5868",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

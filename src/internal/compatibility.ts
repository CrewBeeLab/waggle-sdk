export const sdkCompatibility = {
  sdkVersion: "0.7.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "d78c0f7cbd3c882ebae95d9476b09e431d9089409cebd21f5cb53dc085fbf8ae",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

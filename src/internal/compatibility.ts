export const sdkCompatibility = {
  sdkVersion: "0.8.19",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "453d4aa4f3ce96889dbce63a8c4cda726301e883cbc1432be5e306ece513e33c",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

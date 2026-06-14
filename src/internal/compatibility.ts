export const sdkCompatibility = {
  sdkVersion: "0.8.1",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "dd768cf99660290d8a25e5cef2960b7f1ff85fdef101fac1fe0170b9a12d0a40",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

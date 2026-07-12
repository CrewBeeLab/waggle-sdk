export const sdkCompatibility = {
  sdkVersion: "0.8.7",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "67fa14c57755734de3f1d46282c96b8de825d0398acea69f0a105a84345df0df",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

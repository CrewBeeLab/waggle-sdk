export const sdkCompatibility = {
  sdkVersion: "0.8.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "a02834f42bddd34fe44c8bb1a0043bb2a253e5b571b6d43470d99c583be4bff5",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

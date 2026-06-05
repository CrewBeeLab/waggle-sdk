export const sdkCompatibility = {
  sdkVersion: "0.7.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "6edc2a8b713c8f221094d6b545f4a78139429a17ff239fd9cbe020656afc21b4",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

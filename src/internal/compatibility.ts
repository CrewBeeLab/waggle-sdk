export const sdkCompatibility = {
  sdkVersion: "0.8.8",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "21ab9a56bd8867869fbb24649dab1418871550af068de0950697eb7fd827a37d",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

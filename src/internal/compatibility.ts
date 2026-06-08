export const sdkCompatibility = {
  sdkVersion: "0.8.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "0bca4714e01ca63269eba5bc232ac9ede11b2ee2014edaa2eb61771926f9aa61",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

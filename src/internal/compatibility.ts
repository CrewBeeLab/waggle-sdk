export const sdkCompatibility = {
  sdkVersion: "0.8.4",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "d5ff526aa707629ec327061189b794d0c059fdb071e02f2195fb74103242b10f",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

export const sdkCompatibility = {
  sdkVersion: "0.8.22",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "76753890d217c3e592d8fa79a91e3dc0ab2e464c7553507ade49da85ca0ce485",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

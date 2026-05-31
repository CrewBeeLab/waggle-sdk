export const sdkCompatibility = {
  sdkVersion: "0.7.0",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "2d36315ad469f54a709ee417e1db767ba028331c87b82eb276462201f37dcf97",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

export const sdkCompatibility = {
  sdkVersion: "0.8.1",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "7ca429573813d4e470d3d947aa8d7c844033ddae90ecf8b9f690a71242ac2236",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

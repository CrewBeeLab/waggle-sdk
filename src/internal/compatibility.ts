export const sdkCompatibility = {
  sdkVersion: "0.8.20",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "288eced0d63e76d22046ec251041ca14cf054cbe8a892e9c78f2979b1e77587d",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

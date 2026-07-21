export const sdkCompatibility = {
  sdkVersion: "0.8.16",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "2c9870d176eb0888138a4fccd101f85a23549709f3e99de55d60f5e96b99eb59",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

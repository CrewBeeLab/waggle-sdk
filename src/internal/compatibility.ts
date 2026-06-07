export const sdkCompatibility = {
  sdkVersion: "0.7.1",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "96ea7ddccba49f2dda00bd593f4f81fa0989f2a9f083ed0da25da8f1c5fa6bcc",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

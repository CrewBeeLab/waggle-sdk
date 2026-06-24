export const sdkCompatibility = {
  sdkVersion: "0.8.5",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "8d852ba7ef54072b5f0ec9eb44fc44613733974c577fad488fa92c0c01b0031e",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

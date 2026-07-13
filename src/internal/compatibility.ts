export const sdkCompatibility = {
  sdkVersion: "0.8.8",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "85dec2557a512c1033cc97bd95c33aed73ef07f3500f54f0f279afe8e8647dcd",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

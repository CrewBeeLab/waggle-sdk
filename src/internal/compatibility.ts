export const sdkCompatibility = {
  sdkVersion: "0.7.1",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "5ee891dea7f9ab3600192cc021444c09ac25f9e320c2d815b58065618b814c49",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

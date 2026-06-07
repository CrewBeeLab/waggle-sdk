export const sdkCompatibility = {
  sdkVersion: "0.7.1",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "5d79ec3dbe6576de4cfcad7e660f36cccff104afbccb8d5654cd698c3fb268e0",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

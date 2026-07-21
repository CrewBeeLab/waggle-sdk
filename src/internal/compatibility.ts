export const sdkCompatibility = {
  sdkVersion: "0.8.15",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "cd02e9bbff20df7afb3c765b4fb197f23f37a10611ff0ea23cabdfa93b3aeb04",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

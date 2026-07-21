export const sdkCompatibility = {
  sdkVersion: "0.8.17",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "9bee3d3f35329457e1dc71d7e20729b82bfdd4c8c2674b64e431af71ed5caf77",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

export const sdkCompatibility = {
  sdkVersion: "0.8.14",
  supportedApiVersions: ["waggle.v1"],
  supportedProtocolVersions: ["waggle.v1alpha7"],
  generatedFromProtocolSha: "4d58f6cb496a6b215ec230fa60a41946b2d52727e98ea6d7cd49f8077d7b929e",
} as const;

export type WaggleSdkCompatibility = typeof sdkCompatibility;

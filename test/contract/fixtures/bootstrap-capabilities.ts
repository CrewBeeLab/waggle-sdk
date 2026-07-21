import type { ClientBootstrapResponse } from "../../../dist/contracts/index.js";

declare const bootstrap: ClientBootstrapResponse;

const taskAttentionFeed: boolean | undefined = bootstrap.capabilities.taskAttentionFeed;
const activeTaskSnapshot: boolean | undefined = bootstrap.capabilities.activeTaskSnapshot;
const artifactCenter: boolean | undefined = bootstrap.capabilities.artifactCenter;
const artifactContent: boolean | undefined = bootstrap.capabilities.artifactContent;
const artifactDownload: boolean | undefined = bootstrap.capabilities.artifactDownload;
const artifactRichPreview: boolean | undefined = bootstrap.capabilities.artifactRichPreview;
const artifactExport: boolean | undefined = bootstrap.capabilities.artifactExport;

const legacyBootstrap: ClientBootstrapResponse = {
  server: {
    version: "0.7.0",
    apiVersion: "waggle.v1",
    protocolVersion: "0.3.0"
  },
  capabilities: {
    eventStream: "sse",
    confirmation: true,
    projects: true
  }
};

void taskAttentionFeed;
void activeTaskSnapshot;
void artifactCenter;
void artifactContent;
void artifactDownload;
void artifactRichPreview;
void artifactExport;
void legacyBootstrap;

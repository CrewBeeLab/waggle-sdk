import type {
  ProjectArtifactContentOptions,
  ProjectArtifactContentResponse,
  ProjectArtifactsOptions,
  ProjectArtifactsResponse
} from "../../../dist/contracts/index.js";
import type { WaggleClient } from "../../../dist/client/index.js";

declare const client: WaggleClient;
declare const listOptions: ProjectArtifactsOptions;
declare const contentOptions: ProjectArtifactContentOptions;
declare const page: ProjectArtifactsResponse;
declare const content: ProjectArtifactContentResponse;

const pages: AsyncIterable<ProjectArtifactsResponse> = client.projects.artifactPages("project_1", listOptions);
const contentPromise: Promise<ProjectArtifactContentResponse> = client.projects.artifactContent("project_1", "artifact_1", contentOptions);
const previewMode: "safe_text" | "download_only" | "unavailable" = page.artifacts[0]!.preview.mode;
const nextOffset: number | undefined = content.range.nextOffset;
const blocked: "blocked" = content.security.activeContent;

void pages;
void contentPromise;
void previewMode;
void nextOffset;
void blocked;

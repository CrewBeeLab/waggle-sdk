import type { CreateProjectRequest, ProjectFileSystemConfig, ProjectMetadata, ProjectTemplateId, ProjectTemplatePreviewRequest } from "../contracts/index.js";

export const waggleBuiltinProjectTemplateIds = ["desktop-default", "product-provider-default"] as const;

export function createProjectRequestFromTemplate(input: {
  readonly displayName: string;
  readonly templateId: ProjectTemplateId;
  readonly metadata?: ProjectMetadata;
  readonly filesystem?: ProjectFileSystemConfig;
  readonly policy?: CreateProjectRequest["policy"];
  readonly capabilityBindings?: CreateProjectRequest["capabilityBindings"];
  readonly external?: CreateProjectRequest["external"];
  readonly externalRef?: string;
}): CreateProjectRequest {
  return {
    displayName: input.displayName,
    templateId: input.templateId,
    ...(input.externalRef === undefined ? {} : { externalRef: input.externalRef }),
    ...(input.external === undefined ? {} : { external: input.external }),
    ...(input.metadata === undefined ? {} : { metadata: input.metadata }),
    ...(input.filesystem === undefined ? {} : { filesystem: input.filesystem }),
    ...(input.capabilityBindings === undefined ? {} : { capabilityBindings: input.capabilityBindings }),
    ...(input.policy === undefined ? {} : { policy: input.policy })
  };
}

export function createTemplatePreviewRequest(input: ProjectTemplatePreviewRequest = {}): ProjectTemplatePreviewRequest {
  return { ...input };
}

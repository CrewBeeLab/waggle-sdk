import type { CreateProjectCapabilityBindingRequest, JsonObject, ProjectFileSystemConfig } from "../contracts/index.js";

export const waggleFilesystemCapabilities = [
  "workspace.tree",
  "workspace.read",
  "workspace.search",
  "workspace.glob",
  "workspace.patch",
  "workspace.diff",
  "workspace.artifact.create"
] as const;

export function createFilesystemCapabilityBinding(filesystem?: ProjectFileSystemConfig): CreateProjectCapabilityBindingRequest {
  return {
    providerId: "waggle.filesystem",
    capabilities: waggleFilesystemCapabilities,
    ...(filesystem === undefined ? {} : { config: filesystemConfigJson(filesystem) })
  };
}

export function createCapabilityBinding(input: CreateProjectCapabilityBindingRequest): CreateProjectCapabilityBindingRequest {
  return { ...input, capabilities: Array.from(new Set(input.capabilities)) };
}

function filesystemConfigJson(filesystem: ProjectFileSystemConfig): JsonObject {
  return {
    driver: filesystem.driver,
    ...(filesystem.placement === undefined ? {} : { placement: filesystem.placement }),
    ...(filesystem.rootRef === undefined ? {} : { rootRef: filesystem.rootRef }),
    ...(filesystem.displayPath === undefined ? {} : { displayPath: filesystem.displayPath }),
    ...(filesystem.containerPath === undefined ? {} : { containerPath: filesystem.containerPath }),
    ...(filesystem.accessMode === undefined ? {} : { accessMode: filesystem.accessMode }),
    ...(filesystem.shellMode === undefined ? {} : { shellMode: filesystem.shellMode })
  };
}

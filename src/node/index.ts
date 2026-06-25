export interface LocalProjectRef {
  readonly displayName: string;
  readonly rootPath: string;
  readonly templateId: "desktop-default";
  readonly filesystem: { readonly driver: "process_local"; readonly placement: "desktop_local"; readonly rootRef: string; readonly displayPath: string; readonly accessMode: "staged_write"; readonly shellMode: "ask" };
}

export interface LocalServerConfig {
  readonly baseUrl: string;
  readonly authToken?: string;
  readonly mode: "existing_http" | "managed_sidecar";
}

export interface LocalSidecarConfig {
  readonly host: "127.0.0.1";
  readonly port: number;
  readonly token?: string;
  readonly ephemeral: boolean;
}

export function createLocalProjectRef(rootPath: string, displayName = lastPathSegment(rootPath) ?? "Waggle Project"): LocalProjectRef {
  const normalizedRootPath = rootPath.replace(/[\\/]+$/, "");
  return {
    displayName,
    rootPath: normalizedRootPath,
    templateId: "desktop-default",
    filesystem: { driver: "process_local", placement: "desktop_local", rootRef: normalizedRootPath, displayPath: normalizedRootPath, accessMode: "staged_write", shellMode: "ask" }
  };
}

export function createLocalServerConfig(baseUrl = "http://127.0.0.1:8787", authToken?: string, mode: LocalServerConfig["mode"] = "existing_http"): LocalServerConfig {
  return {
    baseUrl,
    mode,
    ...(authToken === undefined ? {} : { authToken })
  };
}

export function createLocalSidecarConfig(input: { readonly port?: number; readonly token?: string; readonly ephemeral?: boolean } = {}): LocalSidecarConfig {
  return {
    host: "127.0.0.1",
    port: input.port ?? 0,
    ephemeral: input.ephemeral ?? true,
    ...(input.token === undefined ? {} : { token: input.token })
  };
}

function lastPathSegment(path: string): string | undefined {
  const normalized = path.replace(/[\\/]+$/, "");
  const parts = normalized.split(/[\\/]+/).filter((part) => part.length > 0);
  return parts.at(-1);
}

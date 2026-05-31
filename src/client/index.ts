import { WaggleAPIError } from "../errors/index.js";

export interface WaggleClientOptions {
  baseUrl: string;
  auth?: { type: "bearer"; token: string } | { type: "none" };
  fetch?: typeof globalThis.fetch;
  timeout?: number;
  maxRetries?: number;
  responseStyle?: "data";
  userAgent?: string;
  logLevel?: "silent" | "error" | "warn" | "info" | "debug";
}

export interface WaggleClient {
  readonly health: { get(): Promise<unknown> };
  readonly runs: {
    get(runId: string): Promise<unknown>;
    runPermissionBoundary(runId: string): Promise<unknown>;
    confirm(runId: string, body: unknown): Promise<unknown>;
  };
}

export function createWaggleClient(options: WaggleClientOptions): WaggleClient {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  if (!fetchImpl) throw new WaggleAPIError("fetch is not available", { status: 0 });
  const baseUrl = options.baseUrl.replace(/\/$/, "");

  async function request(path: string, init: RequestInit = {}): Promise<unknown> {
    const headers = new Headers(init.headers);
    headers.set("accept", "application/json");
    if (init.body !== undefined && !headers.has("content-type")) headers.set("content-type", "application/json");
    if (options.auth?.type === "bearer") headers.set("authorization", `Bearer ${options.auth.token}`);
    if (options.userAgent) headers.set("user-agent", options.userAgent);

    const response = await fetchImpl(`${baseUrl}${path}`, { ...init, headers });
    if (!response.ok) throw new WaggleAPIError(`Waggle API request failed: ${response.status}`, { status: response.status });
    if (response.status === 204) return undefined;
    return response.json() as Promise<unknown>;
  }

  return {
    health: { get: () => request("/waggle/v1/health") },
    runs: {
      get: (runId) => request(`/waggle/v1/runs/${encodeURIComponent(runId)}`),
      runPermissionBoundary: (runId) => request(`/waggle/v1/runs/${encodeURIComponent(runId)}/run-permission-boundary`),
      confirm: (runId, body) => request(`/waggle/v1/runs/${encodeURIComponent(runId)}/confirmations`, { method: "POST", body: JSON.stringify(body) }),
    },
  };
}

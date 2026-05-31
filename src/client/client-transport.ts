import { WaggleAPIError } from "../errors/index.js";
import type { WaggleClientOptions } from "./index.js";

type WaggleHttpMethod = "GET" | "POST" | "PATCH";

export interface WaggleClientTransport {
  request<TResponse>(method: WaggleHttpMethod, path: string, body?: unknown): Promise<TResponse>;
}

export function createWaggleClientTransport(options: WaggleClientOptions): WaggleClientTransport {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  if (!fetchImpl) throw new WaggleAPIError("fetch is not available", { status: 0 });
  const baseUrl = options.baseUrl.replace(/\/$/, "");

  return {
    async request<TResponse>(method: WaggleHttpMethod, path: string, body?: unknown): Promise<TResponse> {
      const headers = new Headers();
      headers.set("accept", "application/json");
      if (body !== undefined) headers.set("content-type", "application/json");
      if (options.auth?.type === "bearer") headers.set("authorization", `Bearer ${options.auth.token}`);
      if (options.userAgent) headers.set("user-agent", options.userAgent);

      const init: RequestInit = { method, headers };
      if (body !== undefined) init.body = JSON.stringify(body);

      const response = await fetchImpl(`${baseUrl}${path}`, init);
      if (!response.ok) throw new WaggleAPIError(`Waggle API request failed: ${response.status}`, { status: response.status });
      if (response.status === 204) return undefined as TResponse;
      return response.json() as Promise<TResponse>;
    }
  };
}

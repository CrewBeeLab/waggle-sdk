import {
  WaggleAPIConnectionError,
  WaggleAPIConnectionTimeoutError,
  WaggleAPIError,
  WaggleAuthenticationError,
  WaggleBoundaryExpiredError,
  WaggleConflictError,
  WaggleNotFoundError,
  WagglePermissionDeniedError,
  WaggleRateLimitError,
  WaggleToolProviderError,
  WaggleValidationError
} from "../errors/index.js";
import type { WaggleClientOptions } from "./index.js";

type WaggleHttpMethod = "GET" | "POST" | "PATCH";

export interface WaggleClientTransport {
  request<TResponse>(method: WaggleHttpMethod, path: string, body?: unknown): Promise<TResponse>;
}

export function createWaggleClientTransport(options: WaggleClientOptions): WaggleClientTransport {
  const fetchImpl = options.fetch ?? globalThis.fetch;
  if (!fetchImpl) throw new WaggleAPIError("fetch is not available", { status: 0 });
  const baseUrl = options.baseUrl.replace(/\/$/, "");
  const maxRetries = options.maxRetries ?? 2;
  const retryDelayMs = options.retryDelayMs ?? 50;

  return {
    async request<TResponse>(method: WaggleHttpMethod, path: string, body?: unknown): Promise<TResponse> {
      for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        try {
          const response = await fetchWithTimeout(fetchImpl, `${baseUrl}${path}`, createRequestInit(options, method, body), options);
          if (response.ok) {
            if (response.status === 204) return undefined as TResponse;
            return response.json() as Promise<TResponse>;
          }
          const responseBody = await readErrorResponseBody(response);
          if (attempt < maxRetries && shouldRetryResponse(response.status, method, body)) {
            await delay(retryDelayMs);
            continue;
          }
          throw createApiError(response.status, responseBody);
        } catch (error) {
          if (error instanceof WaggleAPIError || error instanceof WaggleValidationError) throw error;
          if (attempt < maxRetries && shouldRetryConnectionError(method, body, error)) {
            await delay(retryDelayMs);
            continue;
          }
          throw normalizeConnectionError(error);
        }
      }
      throw new WaggleAPIConnectionError("Waggle API request failed after retries.");
    }
  };
}

function createRequestInit(options: WaggleClientOptions, method: WaggleHttpMethod, body: unknown): RequestInit {
  const headers = new Headers();
  headers.set("accept", "application/json");
  if (body !== undefined) headers.set("content-type", "application/json");
  if (options.auth?.type === "bearer") headers.set("authorization", `Bearer ${options.auth.token}`);
  if (options.userAgent) headers.set("user-agent", options.userAgent);

  const init: RequestInit = { method, headers };
  if (body !== undefined) init.body = JSON.stringify(body);
  return init;
}

async function fetchWithTimeout(fetchImpl: typeof globalThis.fetch, url: string, init: RequestInit, options: WaggleClientOptions): Promise<Response> {
  if (options.timeout === undefined && options.signal === undefined) {
    return fetchImpl(url, init);
  }

  const controller = new AbortController();
  const timeout = options.timeout === undefined ? undefined : globalThis.setTimeout(() => controller.abort(new Error("Waggle API request timed out.")), options.timeout);
  const abortListener = (): void => controller.abort(options.signal?.reason ?? new Error("Waggle API request aborted."));
  if (options.signal !== undefined) {
    if (options.signal.aborted) abortListener();
    else options.signal.addEventListener("abort", abortListener, { once: true });
  }

  try {
    return await fetchImpl(url, { ...init, signal: controller.signal });
  } catch (error) {
    if (controller.signal.aborted && options.signal?.aborted === true) {
      throw new WaggleAPIConnectionError("Waggle API request was aborted.", { cause: error });
    }
    if (controller.signal.aborted) {
      throw new WaggleAPIConnectionTimeoutError("Waggle API request timed out.", { cause: error });
    }
    throw error;
  } finally {
    if (timeout !== undefined) globalThis.clearTimeout(timeout);
    options.signal?.removeEventListener("abort", abortListener);
  }
}

async function readErrorResponseBody(response: Response): Promise<unknown> {
  const contentType = response.headers.get("content-type") ?? "";
  if (contentType.includes("application/json")) {
    try {
      return await response.json();
    } catch (error) {
      return { parseError: error instanceof Error ? error.message : "unknown" };
    }
  }
  try {
    return await response.text();
  } catch (error) {
    return error instanceof Error ? error.message : "unknown_error_body";
  }
}

function createApiError(status: number, responseBody: unknown): WaggleAPIError | WaggleValidationError {
  const code = readErrorCode(responseBody);
  const message = `Waggle API request failed: ${status}${code === undefined ? "" : ` ${code}`}`;
  const options = code === undefined ? { status, responseBody } : { status, code, responseBody };
  if (code === "boundary_expired") return new WaggleBoundaryExpiredError(message, options);
  if (code === "tool_provider_unavailable") return new WaggleToolProviderError(message, options);
  if (status === 400 || status === 422) return new WaggleValidationError(message, options);
  if (status === 401) return new WaggleAuthenticationError(message, options);
  if (status === 403) return new WagglePermissionDeniedError(message, options);
  if (status === 404) return new WaggleNotFoundError(message, options);
  if (status === 409) return new WaggleConflictError(message, options);
  if (status === 429) return new WaggleRateLimitError(message, options);
  return new WaggleAPIError(message, options);
}

function readErrorCode(responseBody: unknown): string | undefined {
  if (typeof responseBody !== "object" || responseBody === null || Array.isArray(responseBody)) return undefined;
  const error = (responseBody as Record<string, unknown>).error;
  return typeof error === "string" ? error : undefined;
}

function shouldRetryResponse(status: number, method: WaggleHttpMethod, body: unknown): boolean {
  if (!isRetrySafeRequest(method, body)) return false;
  return status === 408 || status === 429 || status >= 500 || (status === 409 && hasIdempotencyKey(body));
}

function shouldRetryConnectionError(method: WaggleHttpMethod, body: unknown, error: unknown): boolean {
  if (error instanceof WaggleAPIConnectionError) return false;
  if (isAbortError(error)) return false;
  return isRetrySafeRequest(method, body);
}

function isRetrySafeRequest(method: WaggleHttpMethod, body: unknown): boolean {
  return method === "GET" || hasIdempotencyKey(body);
}

function hasIdempotencyKey(value: unknown): boolean {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const key = (value as Record<string, unknown>).idempotencyKey;
  const runOptions = (value as Record<string, unknown>).runOptions;
  const runOptionsKey = typeof runOptions === "object" && runOptions !== null && !Array.isArray(runOptions) ? (runOptions as Record<string, unknown>).idempotencyKey : undefined;
  return (typeof key === "string" && key.length > 0) || (typeof runOptionsKey === "string" && runOptionsKey.length > 0);
}

function normalizeConnectionError(error: unknown): WaggleAPIConnectionError {
  if (error instanceof WaggleAPIConnectionError) return error;
  if (isAbortError(error)) return new WaggleAPIConnectionError("Waggle API request was aborted.", { cause: error });
  return new WaggleAPIConnectionError("Waggle API connection failed.", { cause: error });
}

function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError" || error instanceof Error && error.name === "AbortError";
}

async function delay(milliseconds: number): Promise<void> {
  if (milliseconds <= 0) return;
  await new Promise((resolve) => globalThis.setTimeout(resolve, milliseconds));
}

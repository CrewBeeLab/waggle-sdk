import type { CallbackDeliverPayload, ConfirmationDescribePayload, ContextFetchPayload, ProviderCapabilityResolvePayload, ProviderRequestEnvelope, ProviderResponseEnvelope, ToolInvokePayload } from "../contracts/index.js";
import type { ProviderServer } from "../provider/index.js";

export interface ProviderHttpRequest { readonly method: string; readonly url: string; readonly headers?: Headers | Record<string, string>; text(): Promise<string> }
export interface ProviderHttpResponse { readonly status: number; readonly headers: Record<string, string>; readonly body: string }
export interface HttpProviderRouter { fetch(request: ProviderHttpRequest): Promise<ProviderHttpResponse> }
export interface CreateHttpProviderRouterOptions { readonly auth?: { readonly mode: "none" } | { readonly mode: "hmac"; readonly secret: string } | { readonly mode: "service_token"; readonly token: string } }

export function createHttpProviderRouter(provider: ProviderServer, options: CreateHttpProviderRouterOptions = {}): HttpProviderRouter {
  return {
    async fetch(request) {
      const path = new URL(request.url, "http://provider.local").pathname;
      if (request.method === "GET" && path.endsWith("/health")) return json(200, { status: "ok", providerId: provider.bundle.providerId, version: provider.bundle.version, protocolVersion: "waggle.provider.v0.2", capabilitiesHash: hash(JSON.stringify(provider.bundle.capabilities)), time: new Date().toISOString() });
      if (request.method !== "POST") return json(405, { error: "method_not_allowed" });
      const body = await request.text();
      if (!await verifyProviderRequest({ headers: toHeaders(request.headers), body, method: request.method, path }, options.auth)) return json(401, { error: "provider_request_unauthorized" });
      const envelope = parseEnvelope(body);
      if (envelope === undefined) return json(400, { error: "invalid_provider_envelope" });
      try {
        if (path.endsWith("/capabilities/resolve") && isCapabilityResolvePayload(envelope.payload)) return json(200, response(envelope, await provider.resolveCapabilities(context(envelope), envelope.payload)));
        if (path.endsWith("/tools/invoke") && isToolInvokePayload(envelope.payload)) return json(200, response(envelope, await provider.invokeTool(context(envelope), envelope.payload)));
        if (path.endsWith("/contexts/fetch") && isContextFetchPayload(envelope.payload)) return json(200, response(envelope, await provider.fetchContext(context(envelope), envelope.payload)));
        if (path.endsWith("/callbacks/deliver") && isCallbackDeliverPayload(envelope.payload)) return json(200, response(envelope, await provider.deliverCallback(context(envelope), envelope.payload)));
        if (path.endsWith("/confirmations/describe") && isConfirmationDescribePayload(envelope.payload)) return json(200, response(envelope, await provider.describeConfirmation(context(envelope), envelope.payload)));
        if (path.includes("/waggle-provider/v1/")) return json(400, { error: "invalid_provider_payload" });
        return json(404, { error: "provider_route_not_found" });
      } catch (error) {
        return json(500, response(envelope, undefined, { code: "provider_handler_error", message: error instanceof Error ? error.message : "provider handler error" }));
      }
    }
  };
}

export async function verifyProviderRequest(request: { readonly headers: Headers; readonly body: string; readonly method?: string; readonly path?: string }, auth: CreateHttpProviderRouterOptions["auth"] = { mode: "none" }): Promise<boolean> {
  if (auth.mode === "none") return true;
  if (auth.mode === "service_token") return request.headers.get("authorization") === `Bearer ${auth.token}`;
  const timestamp = request.headers.get("x-waggle-timestamp");
  const signature = request.headers.get("x-waggle-signature") ?? "";
  if (timestamp !== null && request.method !== undefined && request.path !== undefined) return signature === await signBody(auth.secret, `${timestamp}.${request.method.toUpperCase()}.${request.path}.${request.body}`);
  return signature === await signBody(auth.secret, request.body);
}

export function signProviderResponse<T>(secret: string, envelope: ProviderResponseEnvelope<T>): ProviderResponseEnvelope<T> {
  return { ...envelope, signature: { mode: "hmac", value: deterministicSignature(secret, JSON.stringify(envelope)) } };
}

function parseEnvelope(body: string): ProviderRequestEnvelope | undefined { try { const parsed = JSON.parse(body) as unknown; return typeof parsed === "object" && parsed !== null && "requestId" in parsed && "payload" in parsed ? parsed as ProviderRequestEnvelope : undefined; } catch { return undefined; } }
function response<T>(request: ProviderRequestEnvelope, output?: T, error?: { code: string; message: string }): ProviderResponseEnvelope<T> { return { requestId: request.requestId, status: error === undefined ? "ok" : "error", ...(output === undefined ? {} : { output }), ...(error === undefined ? {} : { error }), producedAt: new Date().toISOString() }; }
function context(request: ProviderRequestEnvelope) { return { requestId: request.requestId, ...(request.runRef === undefined ? {} : { runRef: request.runRef }) }; }
function json(status: number, value: unknown): ProviderHttpResponse { return { status, headers: { "content-type": "application/json" }, body: JSON.stringify(value) }; }
async function signBody(secret: string, body: string): Promise<string> {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) return deterministicSignature(secret, body);
  const encoder = new TextEncoder();
  const key = await cryptoApi.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const digest = await cryptoApi.subtle.sign("HMAC", key, encoder.encode(body));
  return `sha256=${Array.from(new Uint8Array(digest), (byte) => byte.toString(16).padStart(2, "0")).join("")}`;
}
function deterministicSignature(secret: string, body: string): string { return `sha256=${hashString(`${secret}:${body}`)}`; }
function hash(body: string): string { return `sha256:${hashString(body)}`; }
function hashString(value: string): string { let hashValue = 2166136261; for (let index = 0; index < value.length; index += 1) hashValue = Math.imul(hashValue ^ value.charCodeAt(index), 16777619); return (hashValue >>> 0).toString(16).padStart(8, "0"); }
function toHeaders(headers: Headers | Record<string, string> | undefined): Headers { if (headers instanceof Headers) return headers; const result = new Headers(); for (const [key, value] of Object.entries(headers ?? {})) result.set(key, value); return result; }
function isRecord(value: unknown): value is Readonly<Record<string, unknown>> { return typeof value === "object" && value !== null && !Array.isArray(value); }
function isCapabilityResolvePayload(value: unknown): value is ProviderCapabilityResolvePayload { return isRecord(value) && isRecord(value.project) && isRecord(value.run) && isRecord(value.packageRequirements) && isRecord(value.boundaryDraft); }
function isToolInvokePayload(value: unknown): value is ToolInvokePayload { return isRecord(value) && typeof value.toolCallId === "string" && typeof value.toolName === "string"; }
function isContextFetchPayload(value: unknown): value is ContextFetchPayload { return isRecord(value) && typeof value.contextFetchId === "string" && typeof value.contextKey === "string"; }
function isCallbackDeliverPayload(value: unknown): value is CallbackDeliverPayload { return isRecord(value) && typeof value.eventId === "string" && typeof value.eventType === "string" && typeof value.runId === "string" && typeof value.idempotencyKey === "string"; }
function isConfirmationDescribePayload(value: unknown): value is ConfirmationDescribePayload { return isRecord(value) && typeof value.proposalId === "string" && typeof value.proposalType === "string" && typeof value.requestedBridge === "string"; }

import type { BusinessEffectProposal, JsonObject } from "../contracts/index.js";

export interface ToolDefinition<TInput = unknown, TOutput = unknown> {
  name: string;
  description?: string;
  handler(input: TInput, context: ToolProviderContext): Promise<TOutput> | TOutput;
}

export interface ToolProviderContext {
  runId: string;
  sessionId: string;
  workspaceId: string;
  actorUserId: string;
  idempotencyKey?: string;
}

export interface ToolProviderAuthConfig {
  serviceToken?: string;
  hmacSecret?: string;
  verifier?: ToolProviderRequestVerifier;
}

export interface ToolProviderRequestVerifier {
  verify(request: ToolProviderRequest): boolean | Promise<boolean>;
}

export interface ToolProviderRequest {
  headers: Headers;
  body?: string;
}

export type ToolResult<TOutput = unknown> =
  | { status: "ok"; output: TOutput }
  | { status: "ask"; reason: string; businessEffectProposal?: BusinessEffectProposal }
  | { status: "deny"; reason: string }
  | { status: "error"; error: string };

export const toolResult = {
  ok<T>(output: T): ToolResult<T> {
    return { status: "ok", output };
  },
  ask(reason: string, businessEffectProposal?: BusinessEffectProposal): ToolResult {
    return businessEffectProposal === undefined ? { status: "ask", reason } : { status: "ask", reason, businessEffectProposal };
  },
  deny(reason: string): ToolResult {
    return { status: "deny", reason };
  },
  error(error: string): ToolResult {
    return { status: "error", error };
  },
} as const;

export function defineTool<TInput, TOutput>(definition: ToolDefinition<TInput, TOutput>): ToolDefinition<TInput, TOutput> {
  return definition;
}

export function createToolProvider(tools: readonly ToolDefinition[], auth: ToolProviderAuthConfig = {}) {
  const byName = new Map(tools.map((tool) => [tool.name, tool]));
  return {
    tools,
    verifyRequest(headers: Headers): boolean {
      if (auth.serviceToken) return headers.get("authorization") === `Bearer ${auth.serviceToken}`;
      if (auth.hmacSecret) return Boolean(headers.get("x-waggle-signature"));
      if (auth.verifier) return false;
      return true;
    },
    async verifyRequestAsync(request: ToolProviderRequest): Promise<boolean> {
      if (auth.verifier) return await auth.verifier.verify(request);
      if (auth.serviceToken) return await serviceTokenVerifier(auth.serviceToken).verify(request);
      if (auth.hmacSecret) return await hmacVerifier(auth.hmacSecret).verify(request);
      return true;
    },
    getTool(name: string): ToolDefinition | undefined {
      return byName.get(name);
    },
  };
}

export function serviceTokenVerifier(serviceToken: string): ToolProviderRequestVerifier {
  return {
    verify(request: ToolProviderRequest): boolean {
      return request.headers.get("authorization") === `Bearer ${serviceToken}`;
    },
  };
}

export function hmacVerifier(secret: string, signatureHeader = "x-waggle-signature"): ToolProviderRequestVerifier {
  return {
    async verify(request: ToolProviderRequest): Promise<boolean> {
      const signature = request.headers.get(signatureHeader);
      if (!signature || request.body === undefined) return false;
      return verifyHmacSignature(secret, request.body, signature);
    },
  };
}

export function requireIdempotencyKey(context: ToolProviderContext): string {
  if (!context.idempotencyKey) throw new Error("Waggle tool call requires an idempotency key.");
  return context.idempotencyKey;
}

export function businessEffectProposal(input: Omit<BusinessEffectProposal, "kind" | "requiresConfirmation">): BusinessEffectProposal {
  return {
    ...input,
    kind: "business_effect_proposal",
    requiresConfirmation: true,
  };
}

async function verifyHmacSignature(secret: string, body: string, expectedSignature: string): Promise<boolean> {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) return false;
  try {
    const encoder = new TextEncoder();
    const key = await cryptoApi.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const digest = await cryptoApi.subtle.sign("HMAC", key, encoder.encode(body));
    const hex = bytesToHex(new Uint8Array(digest));
    return timingSafeEqual(hex, normalizeSignature(expectedSignature));
  } catch (error) {
    return error instanceof Error ? false : false;
  }
}

function normalizeSignature(signature: string): string {
  return signature.startsWith("sha256=") ? signature.slice("sha256=".length) : signature;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    const leftCode = left.charCodeAt(index);
    const rightCode = right.charCodeAt(index);
    diff |= leftCode ^ rightCode;
  }
  return diff === 0;
}

export type { JsonObject };

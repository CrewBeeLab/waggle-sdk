import type { BusinessEffectProposal, JsonObject } from "../contracts/index.js";
import { hmacVerifier, serviceTokenVerifier } from "./request-verifiers.js";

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

export { hmacVerifier, serviceTokenVerifier };
export type { JsonObject };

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
  const verifyRequestAsync = async (request: ToolProviderRequest): Promise<boolean> => {
    if (auth.verifier) return await auth.verifier.verify(request);
    if (auth.serviceToken) return await serviceTokenVerifier(auth.serviceToken).verify(request);
    if (auth.hmacSecret) return await hmacVerifier(auth.hmacSecret).verify(request);
    return true;
  };
  return {
    tools,
    verifyRequest(headers: Headers): boolean {
      if (auth.serviceToken) return headers.get("authorization") === `Bearer ${auth.serviceToken}`;
      if (auth.hmacSecret) return Boolean(headers.get("x-waggle-signature"));
      if (auth.verifier) return false;
      return true;
    },
    async verifyRequestAsync(request: ToolProviderRequest): Promise<boolean> {
      return verifyRequestAsync(request);
    },
    getTool(name: string): ToolDefinition | undefined {
      return byName.get(name);
    },
    async handleRequest(request: ToolProviderRequest): Promise<ToolResult> {
      const verified = await verifyRequestAsync(request);
      if (!verified) return toolResult.deny("tool_provider_request_unauthorized");
      const envelope = parseToolProviderEnvelope(request.body);
      if (!envelope.ok) return toolResult.error(envelope.error);
      const tool = byName.get(envelope.value.toolName);
      if (tool === undefined) return toolResult.deny("tool_not_found");
      const handlerResult = await tool.handler(envelope.value.input, envelope.value.context);
      return isToolResult(handlerResult) ? handlerResult : toolResult.ok(handlerResult);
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

interface ParsedToolProviderEnvelope {
  readonly toolName: string;
  readonly input: unknown;
  readonly context: ToolProviderContext;
}

function parseToolProviderEnvelope(body: string | undefined): { readonly ok: true; readonly value: ParsedToolProviderEnvelope } | { readonly ok: false; readonly error: string } {
  if (body === undefined) return { ok: false, error: "tool_provider_request_body_required" };
  let parsed: unknown;
  try {
    parsed = JSON.parse(body);
  } catch {
    return { ok: false, error: "tool_provider_request_body_invalid_json" };
  }
  if (!isRecord(parsed)) return { ok: false, error: "tool_provider_request_body_invalid" };
  if (parsed.kind !== "waggle.product_tool_call") return { ok: false, error: "tool_provider_request_kind_invalid" };
  const toolName = typeof parsed.toolName === "string" ? parsed.toolName : undefined;
  const input = parsed.input;
  if (toolName === undefined) return { ok: false, error: "tool_provider_tool_name_required" };
  const context = createToolProviderContext(parsed);
  if (!context.ok) return context;
  return { ok: true, value: { toolName, input, context: context.value } };
}

function createToolProviderContext(envelope: Readonly<Record<string, unknown>>): { readonly ok: true; readonly value: ToolProviderContext } | { readonly ok: false; readonly error: string } {
  const runId = typeof envelope.runId === "string" ? envelope.runId : undefined;
  const sessionId = typeof envelope.sessionId === "string" ? envelope.sessionId : undefined;
  const workspaceId = typeof envelope.workspaceId === "string" ? envelope.workspaceId : undefined;
  const actorUserId = typeof envelope.actorUserId === "string" ? envelope.actorUserId : undefined;
  const idempotencyKey = typeof envelope.idempotencyKey === "string" ? envelope.idempotencyKey : undefined;
  if (runId === undefined || sessionId === undefined || workspaceId === undefined || actorUserId === undefined) {
    return { ok: false, error: "tool_provider_context_required" };
  }
  return {
    ok: true,
    value: {
      runId,
      sessionId,
      workspaceId,
      actorUserId,
      ...(idempotencyKey === undefined ? {} : { idempotencyKey }),
    },
  };
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isToolResult(value: unknown): value is ToolResult<unknown> {
  return isRecord(value) && typeof value.status === "string" && ["ok", "ask", "deny", "error"].includes(value.status);
}

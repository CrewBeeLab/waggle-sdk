import type { BusinessEffectProposal, JsonObject } from "../contracts/index.js";
import { hmacVerifier, serviceTokenVerifier } from "./request-verifiers.js";

export interface ToolDefinition<TInput = unknown, TOutput = unknown> {
  name: string;
  namespace?: string;
  version?: string;
  description?: string;
  input?: unknown;
  output?: unknown;
  effect?: "read" | "propose" | "draft" | "write" | "destructive" | "system" | string;
  riskLevel?: "low" | "medium" | "high" | "critical" | "system" | string;
  confirmationRequired?: boolean;
  directBusinessWrite?: boolean;
  idempotencyRequired?: boolean;
  handler?: ToolHandler<TInput, TOutput>;
}

export type ToolHandler<TInput = unknown, TOutput = unknown> = (input: TInput, context: ToolProviderContext) => Promise<TOutput> | TOutput;

export interface ToolProviderContext {
  runId: string;
  sessionId: string;
  workspaceId: string;
  actorUserId: string;
  projectId?: string;
  toolCallId?: string;
  runPermissionBoundaryId?: string;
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
  | ({ status: "ok"; output: TOutput } & ToolResultOptions)
  | ({ status: "ask"; reason: string; businessEffectProposal?: BusinessEffectProposal } & ToolResultOptions)
  | { status: "deny"; reason: string }
  | { status: "error"; error: string };

export interface ToolResultOptions {
  readonly userVisibleText?: string;
  readonly redaction?: JsonObject;
  readonly metadata?: JsonObject;
}

export interface ToolProviderConfig extends ToolProviderAuthConfig {
  readonly productId?: string;
  readonly verify?: ToolProviderRequestVerifier;
  readonly tools?: readonly ToolDefinition[];
}

export const toolResult = {
  ok<T>(output: T, options: ToolResultOptions = {}): ToolResult<T> {
    return { status: "ok", output, ...options };
  },
  ask(reasonOrProposal: string | BusinessEffectProposal, proposalOrOptions?: BusinessEffectProposal | ToolResultOptions, maybeOptions: ToolResultOptions = {}): ToolResult {
    if (typeof reasonOrProposal === "string") {
      const businessEffectProposal = isBusinessEffectProposal(proposalOrOptions) ? proposalOrOptions : undefined;
      const options = businessEffectProposal === undefined && isToolResultOptions(proposalOrOptions) ? proposalOrOptions : maybeOptions;
      return businessEffectProposal === undefined ? { status: "ask", reason: reasonOrProposal, ...options } : { status: "ask", reason: reasonOrProposal, businessEffectProposal, ...options };
    }
    const options = isToolResultOptions(proposalOrOptions) ? proposalOrOptions : maybeOptions;
    return { status: "ask", reason: reasonOrProposal.summary, businessEffectProposal: reasonOrProposal, ...options };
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

export function createToolProvider(tools: readonly ToolDefinition[], auth?: ToolProviderAuthConfig): ReturnType<typeof createMutableToolProvider>;
export function createToolProvider(config?: ToolProviderConfig): ReturnType<typeof createMutableToolProvider>;
export function createToolProvider(toolsOrConfig: readonly ToolDefinition[] | ToolProviderConfig = [], auth: ToolProviderAuthConfig = {}) {
  if (isToolDefinitionArray(toolsOrConfig)) return createMutableToolProvider(toolsOrConfig, auth);
  const config = toolsOrConfig;
  const verifier = config.verifier ?? config.verify;
  const authConfig: ToolProviderAuthConfig = {
    ...(config.serviceToken === undefined ? {} : { serviceToken: config.serviceToken }),
    ...(config.hmacSecret === undefined ? {} : { hmacSecret: config.hmacSecret }),
    ...(verifier === undefined ? {} : { verifier })
  };
  return createMutableToolProvider(config.tools ?? [], authConfig);
}

function isToolDefinitionArray(value: readonly ToolDefinition[] | ToolProviderConfig): value is readonly ToolDefinition[] {
  return Array.isArray(value);
}

function createMutableToolProvider(initialTools: readonly ToolDefinition[], auth: ToolProviderAuthConfig = {}) {
  const byName = new Map<string, ToolDefinition>(initialTools.map((tool) => [tool.name, tool]));
  const verifyRequestAsync = async (request: ToolProviderRequest): Promise<boolean> => {
    if (auth.verifier) return await auth.verifier.verify(request);
    if (auth.serviceToken) return await serviceTokenVerifier(auth.serviceToken).verify(request);
    if (auth.hmacSecret) return await hmacVerifier(auth.hmacSecret).verify(request);
    return true;
  };
  return {
    get tools() {
      return [...byName.values()];
    },
    tool<TInput, TOutput>(definition: ToolDefinition<TInput, TOutput>, handler: ToolHandler<TInput, TOutput>): ToolDefinition<TInput, TOutput> {
      const registered: ToolDefinition = { ...definition, handler: (input, context) => handler(input as TInput, context) };
      byName.set(registered.name, registered);
      return registered as ToolDefinition<TInput, TOutput>;
    },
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
      if (tool.handler === undefined) return toolResult.error("tool_handler_missing");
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
  const projectId = typeof envelope.projectId === "string" ? envelope.projectId : undefined;
  const toolCallId = typeof envelope.toolCallId === "string" ? envelope.toolCallId : undefined;
  const runPermissionBoundaryId = typeof envelope.runPermissionBoundaryId === "string" ? envelope.runPermissionBoundaryId : undefined;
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
        ...(projectId === undefined ? {} : { projectId }),
        ...(toolCallId === undefined ? {} : { toolCallId }),
        ...(runPermissionBoundaryId === undefined ? {} : { runPermissionBoundaryId }),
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

function isBusinessEffectProposal(value: unknown): value is BusinessEffectProposal {
  return isRecord(value) && value.kind === "business_effect_proposal" && typeof value.summary === "string";
}

function isToolResultOptions(value: unknown): value is ToolResultOptions {
  return isRecord(value) && !isBusinessEffectProposal(value);
}

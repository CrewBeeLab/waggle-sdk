export interface ToolDefinition<TInput = unknown, TOutput = unknown> {
  name: string;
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
}

export const toolResult = {
  ok<T>(output: T): { status: "ok"; output: T } {
    return { status: "ok", output };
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
      return true;
    },
    getTool(name: string): ToolDefinition | undefined {
      return byName.get(name);
    },
  };
}

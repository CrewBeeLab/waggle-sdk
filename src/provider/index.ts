import type {
  CallbackDeliverOutput,
  CallbackDeliverPayload,
  CallbackEventDefinition,
  ConfirmationBridgeDefinition,
  ConfirmationDescribeOutput,
  ConfirmationDescribePayload,
  ContextDefinition,
  ContextFetchOutput,
  ContextFetchPayload,
  JsonObject,
  ProviderBundle,
  ProviderCapabilityResolveOutput,
  ProviderCapabilityResolvePayload,
  ToolDefinition,
  ToolInvokeOutput,
  ToolInvokePayload
} from "../contracts/index.js";

export const z = {
  object: (shape: Record<string, unknown>) => ({ type: "object", shape }),
  string: () => ({ type: "string" }),
  number: () => ({ type: "number" }),
  array: (items: unknown) => ({ type: "array", items }),
  unknown: () => ({})
} as const;

export interface ProviderServerContext { readonly requestId?: string; readonly runRef?: JsonObject }
export type CapabilityResolver = (ctx: ProviderServerContext, request: ProviderCapabilityResolvePayload) => Promise<ProviderCapabilityResolveOutput> | ProviderCapabilityResolveOutput;
export type ToolHandler = (ctx: ProviderServerContext, payload: ToolInvokePayload) => Promise<ToolInvokeOutput> | ToolInvokeOutput;
export type ContextHandler = (ctx: ProviderServerContext, payload: ContextFetchPayload) => Promise<ContextFetchOutput> | ContextFetchOutput;
export type CallbackHandler = (ctx: ProviderServerContext, payload: CallbackDeliverPayload) => Promise<CallbackDeliverOutput> | CallbackDeliverOutput;
export type ConfirmationHandler = (ctx: ProviderServerContext, payload: ConfirmationDescribePayload) => Promise<ConfirmationDescribeOutput> | ConfirmationDescribeOutput;

export interface ProviderServer {
  readonly bundle: ProviderBundle;
  resolveCapabilities(ctx: ProviderServerContext, request: ProviderCapabilityResolvePayload): Promise<ProviderCapabilityResolveOutput>;
  invokeTool(ctx: ProviderServerContext, payload: ToolInvokePayload): Promise<ToolInvokeOutput>;
  fetchContext(ctx: ProviderServerContext, payload: ContextFetchPayload): Promise<ContextFetchOutput>;
  deliverCallback(ctx: ProviderServerContext, payload: CallbackDeliverPayload): Promise<CallbackDeliverOutput>;
  describeConfirmation(ctx: ProviderServerContext, payload: ConfirmationDescribePayload): Promise<ConfirmationDescribeOutput>;
  tool(name: string, definition: Omit<ToolDefinition, "name"> & Partial<Pick<ToolDefinition, "name">>, handler: ToolHandler): ToolDefinition;
  context(key: string, definition: Omit<ContextDefinition, "key"> & Partial<Pick<ContextDefinition, "key">>, handler: ContextHandler): ContextDefinition;
  callback(eventType: string, definition: Omit<CallbackEventDefinition, "eventType"> & Partial<Pick<CallbackEventDefinition, "eventType">>, handler: CallbackHandler): CallbackEventDefinition;
  confirmationBridge(name: string, definition: ConfirmationBridgeDefinition, handler: ConfirmationHandler): ConfirmationBridgeDefinition;
}

export interface CreateProviderServerOptions { readonly bundle: ProviderBundle; readonly resolveCapabilities?: CapabilityResolver }

export function defineProviderBundle<TBundle extends ProviderBundle>(bundle: TBundle): TBundle { return bundle; }
export function defineTool<TDefinition extends ToolDefinition>(definition: TDefinition): TDefinition { return definition; }
export function defineContext<TDefinition extends ContextDefinition>(definition: TDefinition): TDefinition { return definition; }
export function defineCallbackHandler<TDefinition extends CallbackEventDefinition>(definition: TDefinition): TDefinition { return definition; }
export function defineConfirmationBridge<TDefinition extends ConfirmationBridgeDefinition>(definition: TDefinition): TDefinition { return definition; }
export function defineCapabilityResolver(resolver: CapabilityResolver): CapabilityResolver { return resolver; }

export function createProviderServer(options: CreateProviderServerOptions): ProviderServer {
  const toolHandlers = new Map<string, ToolHandler>();
  const contextHandlers = new Map<string, ContextHandler>();
  const callbackHandlers = new Map<string, CallbackHandler>();
  const confirmationHandlers = new Map<string, ConfirmationHandler>();
  const bundle: ProviderBundle = { ...options.bundle, capabilities: { ...options.bundle.capabilities, tools: [...(options.bundle.capabilities.tools ?? [])], contexts: [...(options.bundle.capabilities.contexts ?? [])], callbacks: [...(options.bundle.capabilities.callbacks ?? [])], confirmations: [...(options.bundle.capabilities.confirmations ?? [])] } };
  return {
    bundle,
    async resolveCapabilities(ctx, request) {
      if (options.resolveCapabilities !== undefined) return options.resolveCapabilities(ctx, request);
      return { enabledTools: request.packageRequirements.requiredTools ?? [], enabledContexts: request.packageRequirements.requiredContexts ?? [], enabledCallbacks: request.packageRequirements.requiredCallbacks ?? [], enabledConfirmationBridges: request.packageRequirements.requiredConfirmationBridges ?? [] };
    },
    async invokeTool(ctx, payload) {
      const handler = toolHandlers.get(payload.toolName);
      if (handler === undefined) throw new Error(`Provider tool handler missing: ${payload.toolName}`);
      return handler(ctx, payload);
    },
    async fetchContext(ctx, payload) {
      const handler = contextHandlers.get(payload.contextKey);
      if (handler === undefined) throw new Error(`Provider context handler missing: ${payload.contextKey}`);
      return handler(ctx, payload);
    },
    async deliverCallback(ctx, payload) {
      const handler = callbackHandlers.get(payload.eventType);
      if (handler === undefined) throw new Error(`Provider callback handler missing: ${payload.eventType}`);
      return handler(ctx, payload);
    },
    async describeConfirmation(ctx, payload) {
      const handler = confirmationHandlers.get(payload.requestedBridge);
      if (handler === undefined) throw new Error(`Provider confirmation bridge handler missing: ${payload.requestedBridge}`);
      return handler(ctx, payload);
    },
    tool(name, definition, handler) {
      const registered = { ...definition, name } as ToolDefinition;
      bundle.capabilities.tools = [...(bundle.capabilities.tools ?? []), registered];
      toolHandlers.set(name, handler);
      return registered;
    },
    context(key, definition, handler) {
      const registered = { ...definition, key } as ContextDefinition;
      bundle.capabilities.contexts = [...(bundle.capabilities.contexts ?? []), registered];
      contextHandlers.set(key, handler);
      return registered;
    },
    callback(eventType, definition, handler) {
      const registered = { ...definition, eventType };
      bundle.capabilities.callbacks = [...(bundle.capabilities.callbacks ?? []), registered];
      callbackHandlers.set(eventType, handler);
      return registered;
    },
    confirmationBridge(name, definition, handler) {
      bundle.capabilities.confirmations = [...(bundle.capabilities.confirmations ?? []), definition];
      confirmationHandlers.set(name, handler);
      return definition;
    }
  };
}

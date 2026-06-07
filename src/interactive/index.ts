import { createWaggleClient, type WaggleClient, type WaggleClientOptions } from "../client/index.js";
import type { AgentRunStatus, ClientBootstrapResponse, ClientCompatibilityResponse, ConfirmationDecisionRequest, ConfirmationResult, CreateProjectRequest, CreateProjectRunRequest, JsonObject, ListProjectsResponse, PermissionExplainRequest, ProjectRunResponse, ProjectSource, PublicProjectView, RunPermissionBoundaryView, RunPermissionsResponse } from "../contracts/index.js";
import type { ParsedRunEvent, RunUnknownEvent } from "../events/index.js";

export interface WaggleInteractiveClientOptions {
  readonly apiBaseUrl: string;
  readonly auth?: WaggleClientOptions["auth"];
  /**
   * Test/polyfill hook only. The interactive layer remains HTTP/SSE-first and
   * does not provide an OpenCode-style in-process app.fetch transport.
   */
  readonly fetchForTesting?: typeof globalThis.fetch;
  readonly stream?: {
    readonly preferred?: "sse" | "polling";
    readonly pollingIntervalMs?: number;
  };
}

/** @deprecated Use WaggleInteractiveClientOptions. */
export type WaggleClientCoreOptions = WaggleInteractiveClientOptions;

export interface ClientProjectRef {
  readonly projectId?: string;
  readonly displayName?: string;
  readonly kind?: CreateProjectRequest["kind"];
  readonly source?: ProjectSource;
}

export interface CreateClientRunInput {
  readonly projectId: string;
  readonly agentPackageId: string;
  readonly actorRef: string;
  readonly input: JsonObject;
  readonly idempotencyKey?: string;
}

export type ClientRunEvent =
  | { readonly kind: "run_event"; readonly id: string; readonly runId: string; readonly sequence: number; readonly type: string; readonly timestamp?: string; readonly payload: JsonObject; readonly raw: unknown }
  | { readonly kind: "unknown"; readonly raw: unknown };

export interface RunViewState {
  readonly runId: string;
  readonly status: AgentRunStatus | "unknown";
  readonly lastSequence: number;
  readonly events: readonly ClientRunEvent[];
  readonly pendingConfirmations: readonly JsonObject[];
  readonly completed: boolean;
  readonly failed: boolean;
}

export interface RunEvidenceBundle {
  readonly run: JsonObject;
  readonly boundary?: RunPermissionBoundaryView;
  readonly events: readonly ClientRunEvent[];
  readonly trace: JsonObject;
  readonly audit: JsonObject;
  readonly toolCalls: JsonObject;
  readonly permissionDecisions: JsonObject;
  readonly permissions: RunPermissionsResponse;
  readonly confirmations: readonly JsonObject[];
}

export interface WaggleInteractiveClient {
  readonly sdk: WaggleClient;
  bootstrap(): Promise<ClientBootstrapResponse>;
  compatibility(): Promise<ClientCompatibilityResponse>;
  doctor(): Promise<JsonObject>;
  projectDoctor(projectId: string): Promise<JsonObject>;
  listProjects(): Promise<ListProjectsResponse>;
  resolveProject(input: ClientProjectRef): Promise<PublicProjectView>;
  listAgentPackages(projectId?: string): Promise<JsonObject>;
  createRun(input: CreateClientRunInput): Promise<ProjectRunResponse>;
  executeRun(runId: string): Promise<JsonObject>;
  streamRun(runId: string, options?: { readonly afterSequence?: number; readonly signal?: AbortSignal }): AsyncIterable<ClientRunEvent>;
  watchRun(runId: string, options?: { readonly signal?: AbortSignal }): AsyncIterable<RunViewState>;
  fetchEvidence(runId: string): Promise<RunEvidenceBundle>;
  explainPermission(runId: string, request: PermissionExplainRequest): Promise<JsonObject>;
  listConfirmations(runId: string): Promise<readonly JsonObject[]>;
  listPendingConfirmations(runId: string): Promise<readonly JsonObject[]>;
  approveConfirmation(runId: string, confirmationId: string, options?: { readonly reason?: string; readonly decidedBy?: string }): Promise<JsonObject>;
  denyConfirmation(runId: string, confirmationId: string, options?: { readonly reason?: string; readonly decidedBy?: string }): Promise<JsonObject>;
  decideConfirmation(runId: string, confirmationId: string, decision: ConfirmationDecisionRequest): Promise<JsonObject>;
  confirm(runId: string, confirmation: ConfirmationResult): Promise<JsonObject>;
}

/** @deprecated Use WaggleInteractiveClient. */
export type WaggleClientCore = WaggleInteractiveClient;

export function createWaggleInteractiveClient(options: WaggleInteractiveClientOptions): WaggleInteractiveClient {
  const sdkOptions: WaggleClientOptions = {
    baseUrl: options.apiBaseUrl,
    userAgent: "@crewbeelab/waggle-sdk/interactive/0.7.1",
    ...(options.auth === undefined ? {} : { auth: options.auth }),
    ...(options.fetchForTesting === undefined ? {} : { fetch: options.fetchForTesting })
  };
  const sdk = createWaggleClient(sdkOptions);
  const pollingIntervalMs = options.stream?.pollingIntervalMs ?? 750;
  const preferred = options.stream?.preferred ?? "sse";

  return {
    sdk,
    bootstrap: () => sdk.client.bootstrap(),
    compatibility: () => sdk.client.compatibility(),
    doctor: () => sdk.doctor.get(),
    projectDoctor: (projectId) => sdk.projects.doctor(projectId),
    listProjects: () => sdk.projects.list(),
    async resolveProject(input) {
      if (input.projectId !== undefined) return (await sdk.projects.get(input.projectId)).project;
      const source = input.source;
      const existing = source === undefined ? undefined : findExistingProjectBySource((await sdk.projects.list({ source })).projects, source);
      if (existing !== undefined) return existing;
      const request: CreateProjectRequest = {
        displayName: input.displayName ?? displayNameFromSource(source) ?? "Waggle Project",
        ...(input.kind === undefined ? {} : { kind: input.kind }),
        ...(source === undefined ? {} : { source })
      };
      return (await sdk.projects.create(request)).project;
    },
    listAgentPackages: (projectId) => projectId === undefined ? sdk.agentPackages.list() : sdk.projects.agentPackages(projectId),
    createRun: (input) => sdk.runs.create(createProjectRunRequest(input)),
    executeRun: (runId) => sdk.runs.execute(runId),
    streamRun: (runId, streamOptions) => streamRun({ sdk, apiBaseUrl: options.apiBaseUrl, auth: options.auth, fetchImpl: options.fetchForTesting ?? globalThis.fetch, preferred, pollingIntervalMs, runId, afterSequence: streamOptions?.afterSequence, signal: streamOptions?.signal }),
    watchRun: (runId, watchOptions) => watchRun({ sdk, runId, events: streamRun({ sdk, apiBaseUrl: options.apiBaseUrl, auth: options.auth, fetchImpl: options.fetchForTesting ?? globalThis.fetch, preferred, pollingIntervalMs, runId, afterSequence: undefined, signal: watchOptions?.signal }) }),
    async fetchEvidence(runId) {
      const [run, boundary, events, trace, audit, toolCalls, permissionDecisions, permissions, confirmations] = await Promise.all([
        sdk.runs.get(runId),
        sdk.runs.runPermissionBoundary(runId).catch(() => undefined),
        collectEvents(sdk.runs.events(runId, { includeUnknown: true })),
        sdk.runs.trace(runId),
        sdk.runs.audit(runId),
        sdk.runs.toolCalls(runId),
        sdk.runs.permissionDecisions(runId),
        sdk.runs.permissions(runId),
        sdk.runs.confirmations(runId).then((response) => response.confirmations)
      ]);
      return { run, ...(boundary === undefined ? {} : { boundary }), events, trace, audit, toolCalls, permissionDecisions, permissions, confirmations };
    },
    explainPermission: (runId, request) => sdk.runs.explainPermission(runId, request),
    listConfirmations: async (runId) => (await sdk.runs.confirmations(runId)).confirmations,
    listPendingConfirmations: async (runId) => (await sdk.runs.confirmations(runId)).confirmations.filter(isPendingConfirmation),
    approveConfirmation: (runId, confirmationId, decisionOptions) => sdk.runs.decideConfirmation(runId, confirmationId, { decision: "approve", ...(decisionOptions?.decidedBy === undefined ? {} : { decidedBy: decisionOptions.decidedBy }), ...(decisionOptions?.reason === undefined ? {} : { reason: decisionOptions.reason }) }),
    denyConfirmation: (runId, confirmationId, decisionOptions) => sdk.runs.decideConfirmation(runId, confirmationId, { decision: "deny", ...(decisionOptions?.decidedBy === undefined ? {} : { decidedBy: decisionOptions.decidedBy }), ...(decisionOptions?.reason === undefined ? {} : { reason: decisionOptions.reason }) }),
    decideConfirmation: (runId, confirmationId, decision) => sdk.runs.decideConfirmation(runId, confirmationId, decision),
    confirm: (runId, confirmation) => sdk.runs.confirm(runId, confirmation)
  };
}

/** @deprecated Use createWaggleInteractiveClient. */
export const createWaggleClientCore = createWaggleInteractiveClient;

function createProjectRunRequest(input: CreateClientRunInput): CreateProjectRunRequest {
  return {
    projectId: input.projectId,
    agentPackageId: input.agentPackageId,
    actorRef: input.actorRef,
    input: input.input,
    ...(input.idempotencyKey === undefined ? {} : { idempotencyKey: input.idempotencyKey })
  };
}

function isPendingConfirmation(confirmation: JsonObject): boolean {
  const status = readString(confirmation, "status");
  if (status === "pending") return true;
  if (readJsonObject(confirmation, "decision") !== undefined) return false;
  return status === undefined;
}

function findExistingProjectBySource(projects: readonly PublicProjectView[], source: ProjectSource): PublicProjectView | undefined {
  const key = projectSourceKey(source);
  return projects.find((project) => projectSourceKey(project.source) === key);
}

function projectSourceKey(source: ProjectSource | undefined): string | undefined {
  if (source === undefined) return undefined;
  if (source.type === "local_fs") return `local_fs:${source.rootPath}`;
  if (source.type === "object_store") return `object_store:${source.rootUri}`;
  if (source.type === "product_api") return `product_api:${source.rootUri}`;
  return "managed";
}

function displayNameFromSource(source: ProjectSource | undefined): string | undefined {
  if (source === undefined) return undefined;
  if (source.type === "local_fs") {
    const normalized = source.rootPath.replace(/[\\/]+$/, "");
    const last = normalized.split(/[\\/]+/).filter((part) => part.length > 0).at(-1);
    return last === undefined || last.length === 0 ? undefined : last;
  }
  if (source.type === "object_store") return source.rootUri;
  if (source.type === "product_api") return source.rootUri;
  return undefined;
}

async function* streamRun(input: { readonly sdk: WaggleClient; readonly apiBaseUrl: string; readonly auth: WaggleClientOptions["auth"] | undefined; readonly fetchImpl: typeof globalThis.fetch | undefined; readonly preferred: "sse" | "polling"; readonly pollingIntervalMs: number; readonly runId: string; readonly afterSequence: number | undefined; readonly signal: AbortSignal | undefined }): AsyncIterable<ClientRunEvent> {
  if (input.preferred === "sse" && input.fetchImpl !== undefined) {
    let afterSequence = input.afterSequence;
    let terminal = false;
    try {
      for await (const event of streamRunSse(input)) {
        if (event.kind === "run_event") {
          afterSequence = Math.max(afterSequence ?? 0, event.sequence);
          terminal = terminal || isTerminalEventType(event.type);
        }
        yield event;
      }
      if (terminal || input.signal?.aborted === true) return;
      yield* pollRunEvents({ sdk: input.sdk, pollingIntervalMs: input.pollingIntervalMs, runId: input.runId, afterSequence, signal: input.signal });
      return;
    } catch (error) {
      if (input.signal?.aborted === true) throw error;
    }
  }
  yield* pollRunEvents(input);
}

async function* pollRunEvents(input: { readonly sdk: WaggleClient; readonly pollingIntervalMs: number; readonly runId: string; readonly afterSequence: number | undefined; readonly signal: AbortSignal | undefined }): AsyncIterable<ClientRunEvent> {
  let afterSequence = input.afterSequence ?? 0;
  let terminal = false;
  while (!terminal && input.signal?.aborted !== true) {
    let emitted = false;
    for await (const parsed of input.sdk.runs.events(input.runId, { afterSequence, includeUnknown: true })) {
      const event = normalizeParsedRunEvent(parsed);
      const sequence = event.kind === "run_event" ? event.sequence : undefined;
      if (sequence !== undefined && sequence > afterSequence) afterSequence = sequence;
      if (event.kind === "run_event" && isTerminalEventType(event.type)) terminal = true;
      emitted = true;
      yield event;
    }
    if (terminal) break;
    const run = await input.sdk.runs.get(input.runId);
    terminal = isTerminalStatus(readString(run, "status"));
    if (terminal && !emitted) break;
    await delay(input.pollingIntervalMs, input.signal);
  }
}

async function* streamRunSse(input: { readonly sdk: WaggleClient; readonly apiBaseUrl: string; readonly auth: WaggleClientOptions["auth"] | undefined; readonly fetchImpl: typeof globalThis.fetch | undefined; readonly runId: string; readonly afterSequence: number | undefined; readonly signal: AbortSignal | undefined }): AsyncIterable<ClientRunEvent> {
  const fetchImpl = input.fetchImpl;
  if (fetchImpl === undefined) return;
  const headers = new Headers();
  headers.set("accept", "text/event-stream");
  if (input.auth?.type === "bearer") headers.set("authorization", `Bearer ${input.auth.token}`);
  const requestInit: RequestInit = { method: "GET", headers, ...(input.signal === undefined ? {} : { signal: input.signal }) };
  const response = await fetchImpl(`${input.apiBaseUrl.replace(/\/$/, "")}${input.sdk.runs.eventStreamPath(input.runId, input.afterSequence)}`, requestInit);
  if (!response.ok || response.body === null) throw new Error(`Waggle SSE stream failed: ${response.status}`);
  const reader = response.body.pipeThrough(new TextDecoderStream()).getReader();
  let buffer = "";
  while (input.signal?.aborted !== true) {
    const chunk = await reader.read();
    if (chunk.done) break;
    buffer += chunk.value;
    let separatorIndex = buffer.indexOf("\n\n");
    while (separatorIndex >= 0) {
      const frame = buffer.slice(0, separatorIndex);
      buffer = buffer.slice(separatorIndex + 2);
      const event = parseSseFrame(frame);
      if (event !== undefined) yield event;
      separatorIndex = buffer.indexOf("\n\n");
    }
  }
}

async function* watchRun(input: { readonly sdk: WaggleClient; readonly runId: string; readonly events: AsyncIterable<ClientRunEvent> }): AsyncIterable<RunViewState> {
  let state: RunViewState = { runId: input.runId, status: "unknown", lastSequence: 0, events: [], pendingConfirmations: [], completed: false, failed: false };
  for await (const event of input.events) {
    state = reduceRunViewState(state, event);
    yield state;
  }
  const run = await input.sdk.runs.get(input.runId);
  state = { ...state, status: normalizeRunStatus(readString(run, "status")), completed: state.completed || isTerminalStatus(readString(run, "status")), failed: state.failed || readString(run, "status") === "failed" };
  yield state;
}

export function reduceRunViewState(state: RunViewState, event: ClientRunEvent): RunViewState {
  if (event.kind !== "run_event") return { ...state, events: [...state.events, event] };
  if (event.sequence <= state.lastSequence) return state;
  const confirmation = readJsonObject(event.payload, "businessEffectProposal");
  return {
    ...state,
    lastSequence: event.sequence,
    events: [...state.events, event],
    pendingConfirmations: confirmation === undefined ? state.pendingConfirmations : [...state.pendingConfirmations, confirmation],
    completed: state.completed || isTerminalEventType(event.type),
    failed: state.failed || event.type === "run.failed",
    status: statusFromEvent(event.type) ?? state.status
  };
}

async function collectEvents(events: AsyncIterable<ParsedRunEvent>): Promise<readonly ClientRunEvent[]> {
  const collected: ClientRunEvent[] = [];
  for await (const event of events) collected.push(normalizeParsedRunEvent(event));
  return collected;
}

function normalizeParsedRunEvent(event: ParsedRunEvent): ClientRunEvent {
  if (isUnknownEvent(event)) return normalizeRawEvent(event.raw);
  return { kind: "run_event", id: event.id, runId: event.runId, sequence: event.sequence, type: event.type, timestamp: event.timestamp, payload: event.payload, raw: event };
}

function normalizeRawEvent(raw: unknown): ClientRunEvent {
  if (!isRecord(raw)) return { kind: "unknown", raw };
  const id = readString(raw, "id");
  const runId = readString(raw, "runId");
  const sequence = readNumber(raw, "sequence");
  const type = readString(raw, "type");
  const payload = readJsonObject(raw, "payload");
  if (id === undefined || runId === undefined || sequence === undefined || type === undefined || payload === undefined) return { kind: "unknown", raw };
  const timestamp = readString(raw, "timestamp");
  return { kind: "run_event", id, runId, sequence, type, payload, raw, ...(timestamp === undefined ? {} : { timestamp }) };
}

function parseSseFrame(frame: string): ClientRunEvent | undefined {
  if (frame.split("\n").some((line) => line === "event: run.heartbeat")) return undefined;
  const dataLine = frame.split("\n").find((line) => line.startsWith("data: "));
  if (dataLine === undefined) return undefined;
  try {
    return normalizeRawEvent(JSON.parse(dataLine.slice("data: ".length)) as unknown);
  } catch {
    return { kind: "unknown", raw: dataLine.slice("data: ".length) };
  }
}

function statusFromEvent(type: string): AgentRunStatus | undefined {
  if (type.startsWith("run.")) {
    const status = normalizeRunStatus(type.slice("run.".length));
    return status === "unknown" ? undefined : status;
  }
  return undefined;
}

function normalizeRunStatus(value: string | undefined): AgentRunStatus | "unknown" {
  return value === "created" || value === "session_resolved" || value === "package_loaded" || value === "permission_boundary_compiled" || value === "context_packed" || value === "worker_scheduled" || value === "running" || value === "waiting_for_tool" || value === "waiting_for_confirmation" || value === "succeeded" || value === "failed" || value === "cancelled" || value === "expired" ? value : "unknown";
}

function isTerminalEventType(type: string): boolean {
  return type === "run.succeeded" || type === "run.failed" || type === "run.cancelled" || type === "run.expired" || type === "run.completed";
}

function isTerminalStatus(status: string | undefined): boolean {
  return status === "succeeded" || status === "failed" || status === "cancelled" || status === "expired";
}

function isUnknownEvent(event: ParsedRunEvent): event is RunUnknownEvent {
  return "raw" in event && event.type === "unknown";
}

function readString(value: unknown, key: string): string | undefined {
  if (!isRecord(value)) return undefined;
  const found = value[key];
  return typeof found === "string" ? found : undefined;
}

function readNumber(value: unknown, key: string): number | undefined {
  if (!isRecord(value)) return undefined;
  const found = value[key];
  return typeof found === "number" ? found : undefined;
}

function readJsonObject(value: unknown, key: string): JsonObject | undefined {
  if (!isRecord(value)) return undefined;
  const found = value[key];
  return isJsonObject(found) ? found : undefined;
}

function isJsonObject(value: unknown): value is JsonObject {
  return isRecord(value) && Object.values(value).every(isJsonValue);
}

function isJsonValue(value: unknown): boolean {
  if (value === null) return true;
  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") return true;
  if (Array.isArray(value)) return value.every(isJsonValue);
  return isJsonObject(value);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

async function delay(milliseconds: number, signal: AbortSignal | undefined): Promise<void> {
  if (milliseconds <= 0 || signal?.aborted === true) return;
  await new Promise<void>((resolve) => {
    const timeout = globalThis.setTimeout(resolve, milliseconds);
    signal?.addEventListener("abort", () => {
      globalThis.clearTimeout(timeout);
      resolve();
    }, { once: true });
  });
}

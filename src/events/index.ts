import type { RunEvent } from "../contracts/index.js";

export interface RunUnknownEvent {
  type: "unknown";
  raw: unknown;
}

export type ParsedRunEvent = RunEvent | RunUnknownEvent;

export interface RunEventReducerState {
  readonly runId?: string;
  readonly lastSequence: number;
  readonly events: readonly RunEvent[];
  readonly unknownEvents: readonly RunUnknownEvent[];
  readonly completed: boolean;
  readonly failed: boolean;
}

export interface RunEventReducer {
  readonly state: RunEventReducerState;
  reduce(value: unknown): RunEventReducerState;
  reset(): RunEventReducerState;
}

export interface OrderedRunEventQueueOptions {
  readonly gapTimeoutMs?: number;
  readonly maxBufferSize?: number;
  readonly allowSparseSequences?: boolean;
  readonly onGap?: (gap: { readonly expected: number; readonly received: number }) => void;
  readonly onDuplicate?: (event: RunEvent) => void;
}

export interface RunEventClient {
  streamRunEvents(runId: string, options?: {
    readonly fromSequence?: number;
    readonly signal?: AbortSignal;
    readonly pollingFallback?: boolean;
  }): AsyncIterable<RunEvent>;

  listRunEvents(runId: string, options?: {
    readonly fromSequence?: number;
    readonly limit?: number;
  }): Promise<readonly RunEvent[]>;
}

export interface CreateRunEventClientInput {
  readonly source: {
    readonly runs: {
      events(runId: string, options?: { readonly fromSequence?: number; readonly limit?: number; readonly includeUnknown?: boolean }): AsyncIterable<ParsedRunEvent>;
      eventStreamPath?(runId: string, options?: { readonly fromSequence?: number; readonly eventName?: "typed" | "legacy" }): string;
    };
  };
  readonly apiBaseUrl?: string;
  readonly fetch?: typeof globalThis.fetch;
  readonly auth?: { readonly type: "bearer"; readonly token: string } | { readonly type: "none" };
  readonly pollingIntervalMs?: number;
}

export class OrderedRunEventQueue {
  readonly #options: OrderedRunEventQueueOptions;
  readonly #buffer = new Map<number, RunEvent>();
  #lastAppliedSequence: number;

  constructor(options: OrderedRunEventQueueOptions & { readonly fromSequence?: number } = {}) {
    this.#options = options;
    this.#lastAppliedSequence = options.fromSequence ?? 0;
  }

  push(event: RunEvent): RunEvent[] {
    if (event.sequence <= this.#lastAppliedSequence || this.#buffer.has(event.sequence)) {
      this.#options.onDuplicate?.(event);
      return [];
    }
    if (this.#options.allowSparseSequences === true) {
      this.#lastAppliedSequence = event.sequence;
      return [event];
    }
    this.#buffer.set(event.sequence, event);
    if (this.#buffer.size > (this.#options.maxBufferSize ?? 1000)) {
      const smallest = [...this.#buffer.keys()].sort((left, right) => left - right)[0];
      if (smallest !== undefined) this.#buffer.delete(smallest);
    }
    const ready: RunEvent[] = [];
    let next = this.#lastAppliedSequence + 1;
    while (this.#buffer.has(next)) {
      const found = this.#buffer.get(next);
      if (found === undefined) break;
      this.#buffer.delete(next);
      ready.push(found);
      this.#lastAppliedSequence = next;
      next += 1;
    }
    if (ready.length === 0 && event.sequence > this.#lastAppliedSequence + 1) {
      this.#options.onGap?.({ expected: this.#lastAppliedSequence + 1, received: event.sequence });
    }
    return ready;
  }

  getLastAppliedSequence(): number {
    return this.#lastAppliedSequence;
  }

  reset(fromSequence = 0): void {
    this.#buffer.clear();
    this.#lastAppliedSequence = fromSequence;
  }
}

export function createRunEventClient(input: CreateRunEventClientInput): RunEventClient {
  const pollingIntervalMs = input.pollingIntervalMs ?? 750;
  return {
    async listRunEvents(runId, options) {
      const events: RunEvent[] = [];
      const listOptions = {
        ...(options?.fromSequence === undefined ? {} : { fromSequence: options.fromSequence }),
        ...(options?.limit === undefined ? {} : { limit: options.limit }),
        includeUnknown: false
      };
      for await (const parsed of input.source.runs.events(runId, listOptions)) {
        if (!isUnknownEvent(parsed)) events.push(parsed);
      }
      return events;
    },
    streamRunEvents(runId, options) {
      return streamRunEvents({ ...input, runId, fromSequence: options?.fromSequence, signal: options?.signal, pollingFallback: options?.pollingFallback ?? true, pollingIntervalMs });
    }
  };
}

export function createRunEventReducer(initialState: Partial<RunEventReducerState> = {}): RunEventReducer {
  let state: RunEventReducerState = {
    lastSequence: initialState.lastSequence ?? 0,
    events: initialState.events ?? [],
    unknownEvents: initialState.unknownEvents ?? [],
    completed: initialState.completed ?? false,
    failed: initialState.failed ?? false,
    ...(initialState.runId === undefined ? {} : { runId: initialState.runId }),
  };

  return {
    get state() {
      return state;
    },
    reduce(value: unknown) {
      const parsed = parseRunEvent(value);
      if (isUnknownEvent(parsed)) {
        state = { ...state, unknownEvents: [...state.unknownEvents, parsed] };
        return state;
      }
      if (state.runId !== undefined && parsed.runId !== state.runId) {
        state = { ...state, unknownEvents: [...state.unknownEvents, { type: "unknown", raw: parsed }] };
        return state;
      }
      if (parsed.sequence <= state.lastSequence || state.events.some((event) => event.id === parsed.id)) return state;
      state = {
        runId: state.runId ?? parsed.runId,
        lastSequence: parsed.sequence,
        events: [...state.events, parsed],
        unknownEvents: state.unknownEvents,
        completed: state.completed || parsed.type === "run.completed" || parsed.type === "run.succeeded",
        failed: state.failed || parsed.type === "run.failed",
      };
      return state;
    },
    reset() {
      state = { lastSequence: 0, events: [], unknownEvents: [], completed: false, failed: false };
      return state;
    },
  };
}

export function parseRunEvent(value: unknown): ParsedRunEvent {
  if (!isRecord(value)) return { type: "unknown", raw: value };
  if (
    typeof value.id === "string" &&
    typeof value.runId === "string" &&
    typeof value.sessionId === "string" &&
    typeof value.sequence === "number" &&
    typeof value.type === "string" &&
    typeof value.timestamp === "string" &&
    isJsonObject(value.payload) &&
      isRunEventVisibility(value.visibility)
  ) {
    return {
      id: value.id,
      ...(typeof value.eventId === "string" ? { eventId: value.eventId } : {}),
      runId: value.runId,
      sessionId: value.sessionId,
      ...(typeof value.projectId === "string" ? { projectId: value.projectId } : {}),
      sequence: value.sequence,
      type: value.type,
      timestamp: value.timestamp,
      payload: value.payload,
      visibility: value.visibility,
      ...(isRunEventSource(value.source) ? { source: value.source } : {}),
      ...(isRunEventRedactionLevel(value.redactionLevel) ? { redactionLevel: value.redactionLevel } : {}),
      ...(isJsonObject(value.correlation) ? { correlation: value.correlation } : {}),
      ...(typeof value.schemaVersion === "string" ? { schemaVersion: value.schemaVersion } : {}),
    };
  }
  return { type: "unknown", raw: value };
}

async function* streamRunEvents(input: CreateRunEventClientInput & { readonly runId: string; readonly fromSequence: number | undefined; readonly signal: AbortSignal | undefined; readonly pollingFallback: boolean; readonly pollingIntervalMs: number }): AsyncIterable<RunEvent> {
  const queue = new OrderedRunEventQueue(input.fromSequence === undefined ? {} : { fromSequence: input.fromSequence });
  let lastSequence = input.fromSequence ?? 0;
  if (input.fetch !== undefined && input.apiBaseUrl !== undefined && input.source.runs.eventStreamPath !== undefined) {
    try {
      for await (const event of streamRunEventsSse(input, lastSequence)) {
        for (const ready of queue.push(event)) {
          lastSequence = ready.sequence;
          yield ready;
          if (isTerminalRunEvent(ready)) return;
        }
      }
      lastSequence = queue.getLastAppliedSequence();
      if (input.signal?.aborted === true || input.pollingFallback === false) return;
    } catch (error) {
      if (input.signal?.aborted === true || input.pollingFallback === false) throw error;
    }
  }

  yield* pollRunEvents({ source: input.source, runId: input.runId, fromSequence: lastSequence, pollingIntervalMs: input.pollingIntervalMs, signal: input.signal });
}

async function* streamRunEventsSse(input: CreateRunEventClientInput & { readonly runId: string; readonly signal: AbortSignal | undefined }, fromSequence: number): AsyncIterable<RunEvent> {
  const fetchImpl = input.fetch;
  const eventStreamPath = input.source.runs.eventStreamPath;
  if (fetchImpl === undefined || input.apiBaseUrl === undefined || eventStreamPath === undefined) return;
  const headers = new Headers();
  headers.set("accept", "text/event-stream");
  if (fromSequence > 0) headers.set("last-event-id", String(fromSequence));
  if (input.auth?.type === "bearer") headers.set("authorization", `Bearer ${input.auth.token}`);
  const response = await fetchImpl(`${input.apiBaseUrl.replace(/\/$/, "")}${eventStreamPath(input.runId, { fromSequence, eventName: "typed" })}`, { method: "GET", headers, ...(input.signal === undefined ? {} : { signal: input.signal }) });
  if (!response.ok || response.body === null) throw new Error(`Waggle run event stream failed: ${response.status}`);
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
      const event = parseSseRunEvent(frame);
      if (event !== undefined) yield event;
      separatorIndex = buffer.indexOf("\n\n");
    }
  }
}

async function* pollRunEvents(input: { readonly source: CreateRunEventClientInput["source"]; readonly runId: string; readonly fromSequence: number; readonly pollingIntervalMs: number; readonly signal: AbortSignal | undefined }): AsyncIterable<RunEvent> {
  let after = input.fromSequence;
  let terminal = false;
  while (!terminal && input.signal?.aborted !== true) {
    let emitted = false;
    for await (const parsed of input.source.runs.events(input.runId, { fromSequence: after, includeUnknown: false })) {
      if (isUnknownEvent(parsed)) continue;
      if (parsed.sequence <= after) continue;
      after = parsed.sequence;
      emitted = true;
      terminal = terminal || isTerminalRunEvent(parsed);
      yield parsed;
    }
    if (terminal || input.signal?.aborted) return;
    if (!emitted) await delay(input.pollingIntervalMs, input.signal);
  }
}

function parseSseRunEvent(frame: string): RunEvent | undefined {
  const lines = frame.split(/\r?\n/);
  const eventName = lines.find((line) => line.startsWith("event: "))?.slice("event: ".length);
  if (eventName === "run.heartbeat") return undefined;
  const data = lines.filter((line) => line.startsWith("data: ")).map((line) => line.slice("data: ".length)).join("\n");
  if (data.length === 0) return undefined;
  const parsed = parseRunEvent(JSON.parse(data) as unknown);
  if (isUnknownEvent(parsed)) return undefined;
  if (eventName !== undefined && eventName !== "run.event" && eventName !== parsed.type) {
    throw new Error(`Waggle SSE event name mismatch: event=${eventName} data.type=${parsed.type}`);
  }
  const id = lines.find((line) => line.startsWith("id: "))?.slice("id: ".length);
  if (id !== undefined) {
    const sequence = Number.parseInt(id, 10);
    if (Number.isFinite(sequence) && sequence !== parsed.sequence) {
      throw new Error(`Waggle SSE id mismatch: id=${id} data.sequence=${parsed.sequence}`);
    }
  }
  return parsed;
}

function isTerminalRunEvent(event: RunEvent): boolean {
  return event.type === "run.succeeded" || event.type === "run.failed" || event.type === "run.cancelled" || event.type === "run.expired" || event.type === "run.completed";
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isUnknownEvent(value: ParsedRunEvent): value is RunUnknownEvent {
  return "raw" in value && value.type === "unknown";
}

function isRunEventVisibility(value: unknown): value is RunEvent["visibility"] {
  return value === "user" || value === "developer" || value === "audit" || value === "product" || value === "dev_console" || value === "internal";
}

function isRunEventSource(value: unknown): value is NonNullable<RunEvent["source"]> {
  return value === "control_plane" || value === "runtime" || value === "model" || value === "tool_proxy" || value === "workspace_guard" || value === "provider" || value === "user" || value === "system";
}

function isRunEventRedactionLevel(value: unknown): value is NonNullable<RunEvent["redactionLevel"]> {
  return value === "none" || value === "partial" || value === "full";
}

function isJsonObject(value: unknown): value is RunEvent["payload"] {
  return isRecord(value) && Object.values(value).every(isJsonValue);
}

function isJsonValue(value: unknown): boolean {
  if (value === null) return true;
  if (["boolean", "number", "string"].includes(typeof value)) return true;
  if (Array.isArray(value)) return value.every(isJsonValue);
  return isJsonObject(value);
}

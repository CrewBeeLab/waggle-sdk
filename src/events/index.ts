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
  readonly onGap?: (gap: { readonly expected: number; readonly received: number }) => void;
  readonly onDuplicate?: (event: RunEvent) => void;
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

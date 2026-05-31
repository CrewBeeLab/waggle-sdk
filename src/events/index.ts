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
    (value.visibility === "product" || value.visibility === "dev_console" || value.visibility === "internal")
  ) {
    return {
      id: value.id,
      runId: value.runId,
      sessionId: value.sessionId,
      sequence: value.sequence,
      type: value.type,
      timestamp: value.timestamp,
      payload: value.payload,
      visibility: value.visibility,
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

function isJsonObject(value: unknown): value is RunEvent["payload"] {
  return isRecord(value) && Object.values(value).every(isJsonValue);
}

function isJsonValue(value: unknown): boolean {
  if (value === null) return true;
  if (["boolean", "number", "string"].includes(typeof value)) return true;
  if (Array.isArray(value)) return value.every(isJsonValue);
  return isJsonObject(value);
}

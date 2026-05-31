import type { RunEvent } from "../contracts/index.js";

export interface RunUnknownEvent {
  type: "unknown";
  raw: unknown;
}

export type ParsedRunEvent = RunEvent | RunUnknownEvent;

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

function isJsonObject(value: unknown): value is RunEvent["payload"] {
  return isRecord(value) && Object.values(value).every(isJsonValue);
}

function isJsonValue(value: unknown): boolean {
  if (value === null) return true;
  if (["boolean", "number", "string"].includes(typeof value)) return true;
  if (Array.isArray(value)) return value.every(isJsonValue);
  return isJsonObject(value);
}

import type { JsonObject, RunPermissionBoundaryView } from "../contracts/index.js";
export type { ClientRunEvent, RunEvidenceBundle, RunViewState } from "../interactive/index.js";

export interface ToolCallView {
  readonly id: string;
  readonly runId: string;
  readonly toolName: string;
  readonly status: "requested" | "allowed" | "waiting" | "denied" | "executed" | "failed" | string;
  readonly decision?: "allow" | "ask" | "deny";
  readonly risk?: "low" | "medium" | "high" | "critical" | "system" | string;
  readonly inputSummary?: string;
  readonly redactedInput?: JsonObject;
  readonly outputSummary?: string;
  readonly redactedOutput?: JsonObject;
  readonly latencyMs?: number;
  readonly idempotencyKey?: string;
  readonly traceRefs: readonly string[];
}

export interface ConfirmationView {
  readonly id: string;
  readonly runId: string;
  readonly type: "tool_permission" | "business_effect" | string;
  readonly title?: string;
  readonly summary?: string;
  readonly risk?: "low" | "medium" | "high" | "critical" | string;
  readonly requestedAction?: string;
  readonly toolCallId?: string;
  readonly businessEffectProposalId?: string;
  readonly preview?: JsonObject;
  readonly decision?: "pending" | "approved" | "denied" | string;
  readonly evidenceRefs: readonly string[];
}

export interface BoundaryView {
  readonly boundaryId: string;
  readonly runId: string;
  readonly allowedTools: readonly string[];
  readonly askTools: readonly string[];
  readonly deniedTools: readonly string[];
  readonly policyHash?: string;
}

export interface TraceTimelineItem {
  readonly id: string;
  readonly runId: string;
  readonly sequence: number;
  readonly type: string;
  readonly timestamp?: string;
}

export function toBoundaryView(input: RunPermissionBoundaryView): BoundaryView {
  const policyHash = readString(input, "policyHash");
  return {
    boundaryId: input.boundaryId,
    runId: input.runId,
    allowedTools: input.allowedTools,
    askTools: input.askTools,
    deniedTools: input.deniedTools,
    ...(policyHash === undefined ? {} : { policyHash })
  };
}

export function toTraceTimelineItems(input: unknown): readonly TraceTimelineItem[] {
  const events = isRecord(input) && Array.isArray(input.events) ? input.events : Array.isArray(input) ? input : [];
  return events.flatMap((event): TraceTimelineItem[] => {
    if (!isRecord(event)) return [];
    const id = readString(event, "id");
    const runId = readString(event, "runId");
    const sequence = readNumber(event, "sequence");
    const type = readString(event, "type");
    if (id === undefined || runId === undefined || sequence === undefined || type === undefined) return [];
    const timestamp = readString(event, "timestamp");
    return [{ id, runId, sequence, type, ...(timestamp === undefined ? {} : { timestamp }) }];
  }).sort((left, right) => left.sequence - right.sequence);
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

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

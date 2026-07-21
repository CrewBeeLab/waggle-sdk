import type { JsonObject, RunEvent, RunPermissionBoundaryView, ToolCallPublicView, ToolPreview } from "../contracts/index.js";
import { OrderedRunEventQueue } from "../events/index.js";
import type { ParsedRunEvent } from "../events/index.js";
import type { WaggleClient } from "../client/index.js";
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

export type TimelineSegment =
  | AssistantTextSegment
  | ToolCallSegment
  | ApprovalSegment
  | DiffSummarySegment
  | ArtifactSegment
  | ErrorSegment
  | SystemNoteSegment;

export interface TimelineSegmentBase {
  readonly id: string;
  readonly kind: string;
  readonly runId: string;
  readonly sequence: number;
  readonly timestamp?: string;
}

export interface AssistantTextSegment extends TimelineSegmentBase {
  readonly kind: "assistant_text";
  readonly contentKind?: "text" | "thinking" | string;
  readonly messageId?: string;
  readonly messagePartId: string;
  readonly text: string;
  readonly completed: boolean;
  readonly renderHint?: "plain_streaming" | "markdown" | string;
}

export interface ToolCallSegment extends TimelineSegmentBase {
  readonly kind: "tool_call";
  readonly toolCallId: string;
  readonly toolName?: string;
  readonly status: ToolCallPublicView["status"] | "running" | "succeeded" | "failed" | "denied";
  readonly publicView: ToolCallPublicView;
}

export interface ApprovalSegment extends TimelineSegmentBase {
  readonly kind: "approval";
  readonly confirmationId: string;
  readonly title: string;
  readonly reason?: string;
  readonly toolCallId?: string;
  readonly diffRef?: JsonObject;
  readonly resolved?: boolean;
}

export interface DiffSummarySegment extends TimelineSegmentBase {
  readonly kind: "diff_summary";
  readonly diffId: string;
  readonly toolCallId?: string;
  readonly summary: string;
  readonly changedFiles: readonly JsonObject[];
}

export interface ArtifactSegment extends TimelineSegmentBase {
  readonly kind: "artifact";
  readonly artifactId: string;
  readonly title?: string;
  readonly path?: string;
}

export interface ErrorSegment extends TimelineSegmentBase {
  readonly kind: "error";
  readonly message: string;
  readonly code?: string;
  readonly category?: string;
  readonly retryable?: boolean;
  readonly upstreamStatus?: number;
  readonly providerCode?: string;
}

export interface SystemNoteSegment extends TimelineSegmentBase {
  readonly kind: "system_note";
  readonly label: string;
}

export interface TimelineState {
  readonly runId: string;
  readonly sessionId?: string;
  readonly segmentsById: Record<string, TimelineSegment>;
  readonly orderedSegmentIds: readonly string[];
  readonly activeAssistantPartId?: string;
  readonly selectedSegmentId?: string;
  readonly lastSequence: number;
}

export interface StreamBufferOptions {
  readonly minCharsCjk?: number;
  readonly minCharsLatin?: number;
  readonly maxDelayMs?: number;
  readonly punctuationFlush?: boolean;
}

export type RunLoopPhase = "idle" | "thinking" | "using_tools" | "waiting_for_approval" | "applying_changes" | "done" | "failed" | "cancelled";

export interface RunLoopStripViewState {
  readonly phase: RunLoopPhase;
  readonly label: string;
  readonly detail?: string;
  readonly activeToolCallId?: string;
  readonly pendingConfirmationId?: string;
  readonly stats?: {
    readonly toolsUsed: number;
    readonly filesChanged: number;
    readonly approvalsPending: number;
  };
}

export interface RunTimelineController {
  start(): Promise<void>;
  stop(): void;
  getState(): TimelineState;
  subscribe(listener: (state: TimelineState) => void): () => void;
  selectSegment(segmentId: string): void;
}

export interface CreateRunTimelineControllerInput {
  readonly client: WaggleClient;
  readonly runId: string;
  readonly sessionId?: string;
  readonly initialEvents?: readonly RunEvent[];
  readonly fromSequence?: number;
  readonly streamBufferOptions?: StreamBufferOptions;
}

export class AssistantTextStreamBuffer {
  readonly #options: Required<StreamBufferOptions>;
  #committed = "";
  #pending = "";
  #lastFlushAt = 0;

  constructor(options: StreamBufferOptions = {}) {
    this.#options = { minCharsCjk: options.minCharsCjk ?? 8, minCharsLatin: options.minCharsLatin ?? 20, maxDelayMs: options.maxDelayMs ?? 50, punctuationFlush: options.punctuationFlush ?? true };
  }

  append(delta: string): void {
    this.#pending += delta;
  }

  shouldFlush(now: number): boolean {
    if (this.#pending.length === 0) return false;
    if (this.#options.punctuationFlush && /[。！？.!?\n]$/.test(this.#pending)) return true;
    const minChars = /[\u3400-\u9fff]/.test(this.#pending) ? this.#options.minCharsCjk : this.#options.minCharsLatin;
    return this.#pending.length >= minChars || now - this.#lastFlushAt >= this.#options.maxDelayMs;
  }

  flush(now: number): string {
    const flushed = this.#pending;
    this.#committed += flushed;
    this.#pending = "";
    this.#lastFlushAt = now;
    return flushed;
  }

  complete(finalText: string): string {
    this.#committed = finalText;
    this.#pending = "";
    return this.#committed;
  }

  getCommitted(): string { return this.#committed; }
  getPending(): string { return this.#pending; }
}

export function createFrameFlushScheduler(options: { readonly now?: () => number; readonly scheduleFrame: (cb: () => void) => void; readonly onFlush: () => void }): { readonly requestFlush: () => void } {
  let scheduled = false;
  return {
    requestFlush() {
      if (scheduled) return;
      scheduled = true;
      options.scheduleFrame(() => {
        scheduled = false;
        options.onFlush();
      });
    }
  };
}

export function createTimelineState(runId: string, sessionId?: string): TimelineState {
  return { runId, ...(sessionId === undefined ? {} : { sessionId }), segmentsById: {}, orderedSegmentIds: [], lastSequence: 0 };
}

export function createRunLoopStripState(): RunLoopStripViewState {
  return { phase: "idle", label: "Idle", stats: { toolsUsed: 0, filesChanged: 0, approvalsPending: 0 } };
}

export function reduceTimelineEvent(state: TimelineState, event: RunEvent): TimelineState {
  if (event.sequence <= state.lastSequence) return state;
  if (event.type === "message.part.started") return upsertSegment({ ...state, activeAssistantPartId: messagePartId(event), lastSequence: event.sequence }, assistantSegment(event, ""));
  if (event.type === "message.part.delta" || event.type === "message.delta") return appendAssistantDelta(state, event);
  if (event.type === "message.part.completed" || event.type === "message.completed") return completeAssistantSegment(state, event);
  if (event.type === "tool.call.started" || event.type === "tool.call.input.available" || event.type === "tool.call.output.delta" || event.type === "tool.call.completed" || event.type === "tool.call.failed" || event.type === "tool.call.denied") return reduceToolCallSegment(state, event);
  if (event.type === "confirmation.required" || event.type === "confirmation.requested") return upsertSegment({ ...state, lastSequence: event.sequence }, approvalSegment(event));
  if (event.type === "confirmation.resolved" || event.type === "confirmation.recorded") return resolveApprovalSegment(state, event);
  if (event.type === "diff.created") return upsertSegment({ ...state, lastSequence: event.sequence }, diffSegment(event));
  if (event.type === "artifact.created") return upsertSegment({ ...state, lastSequence: event.sequence }, artifactSegment(event));
  if (event.type === "run.failed") return upsertSegment({ ...state, lastSequence: event.sequence }, errorSegment(event));
  return { ...state, lastSequence: event.sequence };
}

export function reduceRunLoopStripEvent(state: RunLoopStripViewState, event: RunEvent): RunLoopStripViewState {
  const stats = stripStats(state);
  if (event.type === "run.started") return stripState("thinking", "Thinking", state, { stats });
  if (event.type === "run.loop.phase_changed") return reduceLoopPhaseChanged(state, event);
  if (event.type === "message.part.started" || event.type === "message.part.delta") return state.phase === "waiting_for_approval" ? state : stripState("thinking", "Thinking", state, { stats });
  if (event.type === "tool.call.started" || event.type === "tool.call.input.available" || event.type === "tool.call.output.delta") {
    const toolCallId = readCorrelation(event, "toolCallId") ?? readString(event.payload, "toolCallId");
    return stripState("using_tools", "Using tools", state, { stats: { ...stats, toolsUsed: event.type === "tool.call.started" ? stats.toolsUsed + 1 : stats.toolsUsed }, ...(toolCallId === undefined ? {} : { activeToolCallId: toolCallId }), ...detailOption(readToolLabel(event)) });
  }
  if (event.type === "tool.call.failed" || event.type === "run.failed") return stripState("failed", "Failed", state, { stats, ...detailOption(readString(event.payload, "message") ?? readString(event.payload, "reason")) });
  if (event.type === "tool.call.denied") return stripState("waiting_for_approval", "Tool denied", state, { stats, ...detailOption(readString(event.payload, "reason")) });
  if (event.type === "tool.call.completed") return stripState("thinking", "Thinking", state, { stats });
  if (event.type === "confirmation.required" || event.type === "confirmation.requested") {
    const pendingConfirmationId = readCorrelation(event, "confirmationId") ?? readString(event.payload, "confirmationId") ?? readString(event.payload, "proposalId");
    return stripState("waiting_for_approval", "Waiting for approval", state, { stats: { ...stats, approvalsPending: stats.approvalsPending + 1 }, ...(pendingConfirmationId === undefined ? {} : { pendingConfirmationId }), ...detailOption(readString(event.payload, "title") ?? readString(event.payload, "reason")) });
  }
  if (event.type === "confirmation.resolved" || event.type === "confirmation.recorded") return stripState("thinking", "Thinking", state, { stats: { ...stats, approvalsPending: Math.max(0, stats.approvalsPending - 1) } });
  if (event.type === "diff.created") return stripState("applying_changes", "Applying changes", state, { stats: { ...stats, filesChanged: stats.filesChanged + readJsonArray(event.payload, "changedFiles").length }, ...detailOption(readString(event.payload, "diffSummary")) });
  if (event.type === "workspace.operation.recorded") {
    const operation = readString(event.payload, "operation");
    return operation === "patch" || operation === "write" || operation === "artifact_create" ? stripState("applying_changes", "Applying changes", state, { stats, ...detailOption(readString(event.payload, "path")) }) : state;
  }
  if (event.type === "run.succeeded" || event.type === "run.completed") return stripState("done", "Done", state, { stats });
  if (event.type === "run.cancelled") return stripState("cancelled", "Cancelled", state, { stats });
  return state;
}

export function createRunTimelineController(input: CreateRunTimelineControllerInput): RunTimelineController {
  let stopped = false;
  let running: Promise<void> | undefined;
  let state = (input.initialEvents ?? [])
    .slice()
    .sort((left, right) => left.sequence - right.sequence)
    .reduce(reduceTimelineEvent, createTimelineState(input.runId, input.sessionId));
  const listeners = new Set<(state: TimelineState) => void>();
  const queue = new OrderedRunEventQueue({ fromSequence: Math.max(input.fromSequence ?? 0, state.lastSequence), allowSparseSequences: true });
  void input.streamBufferOptions;

  const notify = () => {
    for (const listener of listeners) listener(state);
  };
  const applyEvent = (event: RunEvent) => {
    for (const ready of queue.push(event)) state = reduceTimelineEvent(state, ready);
    notify();
  };

  return {
    async start() {
      if (running !== undefined) return running;
      stopped = false;
      running = (async () => {
        for await (const event of input.client.runs.events(input.runId, { fromSequence: queue.getLastAppliedSequence() })) {
          if (stopped) break;
          if (isParsedRunEvent(event)) applyEvent(event);
        }
      })();
      return running;
    },
    stop() { stopped = true; },
    getState() { return state; },
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    selectSegment(segmentId) {
      state = { ...state, selectedSegmentId: segmentId };
      notify();
    }
  };
}

export function buildToolSegmentView(publicView: ToolCallPublicView, options: { readonly developerMode?: boolean; readonly productMode?: boolean } = {}): ToolCallPublicView {
  if (options.productMode === true) {
    const { toolName: _toolName, developerRefs: _developerRefs, ...rest } = publicView;
    return rest;
  }
  if (options.developerMode !== true) {
    const { developerRefs: _developerRefs, ...rest } = publicView;
    return rest;
  }
  return publicView;
}

export function fallbackToolTitle(toolName: string): string {
  if (toolName === "workspace.read") return "Read file";
  if (toolName === "workspace.search") return "Search project";
  if (toolName === "workspace.glob") return "Find files";
  if (toolName === "workspace.artifact.create") return "Create artifact";
  if (toolName === "workspace.patch") return "Prepare file change";
  if (toolName === "workspace.diff") return "Generate diff";
  if (toolName === "shell.exec") return "Run command";
  return "Use tool";
}

export function fallbackToolTarget(inputPreview?: ToolPreview): string | undefined {
  return inputPreview?.path ?? inputPreview?.content ?? inputPreview?.label;
}

export function formatToolDuration(ms?: number): string {
  if (ms === undefined) return "";
  if (ms < 1000) return `${ms}ms`;
  return `${(ms / 1000).toFixed(1)}s`;
}

function appendAssistantDelta(state: TimelineState, event: RunEvent): TimelineState {
  const id = messagePartId(event);
  const existing = state.segmentsById[id];
  const delta = readString(event.payload, "delta") ?? readString(event.payload, "content") ?? "";
  const current = existing?.kind === "assistant_text" ? existing : assistantSegment(event, "");
  return upsertSegment({ ...state, activeAssistantPartId: id, lastSequence: event.sequence }, { ...current, text: `${current.text}${delta}`, sequence: Math.min(current.sequence, event.sequence), ...(event.timestamp === undefined ? {} : { timestamp: current.timestamp ?? event.timestamp }) });
}

function completeAssistantSegment(state: TimelineState, event: RunEvent): TimelineState {
  const id = messagePartId(event);
  const existing = state.segmentsById[id];
  const finalText = readString(event.payload, "finalText") ?? readString(event.payload, "content");
  const current = existing?.kind === "assistant_text" ? existing : assistantSegment(event, "");
  const { activeAssistantPartId: _activeAssistantPartId, ...rest } = state;
  return upsertSegment({ ...rest, lastSequence: event.sequence }, { ...current, text: finalText ?? current.text, completed: true });
}

function reduceToolCallSegment(state: TimelineState, event: RunEvent): TimelineState {
  const toolCallId = readCorrelation(event, "toolCallId") ?? readString(event.payload, "toolCallId") ?? `tool_${event.sequence}`;
  const id = `tool:${toolCallId}`;
  const existing = state.segmentsById[id];
  const previousPublicView = existing?.kind === "tool_call" ? existing.publicView : undefined;
  const eventPublicView = readToolCallPublicView(event.payload);
  const basePublicView = mergeToolPublicView(previousPublicView, eventPublicView ?? fallbackToolPublicView(event, toolCallId));
  const inputPreview = readJsonObject(event.payload, "inputPreview") as ToolPreview | undefined;
  const outputPreviewDelta = readJsonObject(event.payload, "outputPreviewDelta") as ToolPreview | undefined;
  const publicView = {
    ...basePublicView,
    ...(inputPreview === undefined ? {} : { inputPreview: mergeToolPreviewSnapshot(basePublicView.inputPreview, inputPreview) }),
    ...(outputPreviewDelta === undefined ? {} : { outputPreview: mergeToolPreview(basePublicView.outputPreview, outputPreviewDelta) })
  };
  const status = event.type === "tool.call.completed" ? "succeeded" : event.type === "tool.call.failed" ? "failed" : event.type === "tool.call.denied" ? "denied" : publicView.status;
  return upsertSegment({ ...state, lastSequence: event.sequence }, {
    id,
    kind: "tool_call",
    runId: event.runId,
    sequence: existing?.sequence ?? event.sequence,
    ...(event.timestamp === undefined ? {} : { timestamp: existing?.timestamp ?? event.timestamp }),
    toolCallId,
    ...(publicView.toolName === undefined ? {} : { toolName: publicView.toolName }),
    status,
    publicView: { ...publicView, status }
  });
}

function mergeToolPublicView(previous: ToolCallPublicView | undefined, next: ToolCallPublicView): ToolCallPublicView {
  if (previous === undefined) return next;
  const inputPreview = mergeOptionalToolPreview(previous.inputPreview, next.inputPreview);
  const outputPreview = mergeOptionalToolPreview(previous.outputPreview, next.outputPreview);
  return {
    ...previous,
    ...next,
    ...(inputPreview === undefined ? {} : { inputPreview }),
    ...(outputPreview === undefined ? {} : { outputPreview })
  };
}

function mergeOptionalToolPreview(previous: ToolPreview | undefined, next: ToolPreview | undefined): ToolPreview | undefined {
  if (previous === undefined) return next;
  if (next === undefined) return previous;
  return mergeToolPreviewSnapshot(previous, next);
}

function resolveApprovalSegment(state: TimelineState, event: RunEvent): TimelineState {
  const confirmationId = readCorrelation(event, "confirmationId") ?? readString(event.payload, "confirmationId") ?? readString(event.payload, "proposalId");
  if (confirmationId === undefined) return { ...state, lastSequence: event.sequence };
  const id = `approval:${confirmationId}`;
  const existing = state.segmentsById[id];
  if (existing?.kind !== "approval") return { ...state, lastSequence: event.sequence };
  return upsertSegment({ ...state, lastSequence: event.sequence }, { ...existing, resolved: true });
}

function assistantSegment(event: RunEvent, text: string): AssistantTextSegment {
  const id = messagePartId(event);
  const messageId = readString(event.payload, "messageId");
  const renderHint = readString(event.payload, "renderHint");
  const contentKind = readString(event.payload, "kind");
  return { id, kind: "assistant_text", runId: event.runId, sequence: event.sequence, ...(event.timestamp === undefined ? {} : { timestamp: event.timestamp }), ...(messageId === undefined ? {} : { messageId }), ...(contentKind === undefined ? {} : { contentKind }), messagePartId: id, text, completed: false, ...(renderHint === undefined ? {} : { renderHint }) };
}

function approvalSegment(event: RunEvent): ApprovalSegment {
  const confirmationId = readCorrelation(event, "confirmationId") ?? readString(event.payload, "confirmationId") ?? readString(event.payload, "proposalId") ?? `confirmation_${event.sequence}`;
  const reason = readString(event.payload, "reason");
  const toolCallId = readCorrelation(event, "toolCallId");
  const diffRef = readJsonObject(event.payload, "diffRef");
  return { id: `approval:${confirmationId}`, kind: "approval", runId: event.runId, sequence: event.sequence, ...(event.timestamp === undefined ? {} : { timestamp: event.timestamp }), confirmationId, title: readString(event.payload, "title") ?? "Approval required", ...(reason === undefined ? {} : { reason }), ...(toolCallId === undefined ? {} : { toolCallId }), ...(diffRef === undefined ? {} : { diffRef }) };
}

function diffSegment(event: RunEvent): DiffSummarySegment {
  const diffId = readCorrelation(event, "diffId") ?? readString(event.payload, "diffId") ?? `diff_${event.sequence}`;
  const toolCallId = readCorrelation(event, "toolCallId");
  return { id: `diff:${diffId}`, kind: "diff_summary", runId: event.runId, sequence: event.sequence, ...(event.timestamp === undefined ? {} : { timestamp: event.timestamp }), diffId, ...(toolCallId === undefined ? {} : { toolCallId }), summary: readString(event.payload, "diffSummary") ?? "Diff created", changedFiles: readJsonArray(event.payload, "changedFiles") };
}

function artifactSegment(event: RunEvent): ArtifactSegment {
  const artifactId = readCorrelation(event, "artifactId") ?? readString(event.payload, "artifactId") ?? readString(event.payload, "id") ?? `artifact_${event.sequence}`;
  const title = readString(event.payload, "title");
  const path = readString(event.payload, "path");
  return { id: `artifact:${artifactId}`, kind: "artifact", runId: event.runId, sequence: event.sequence, ...(event.timestamp === undefined ? {} : { timestamp: event.timestamp }), artifactId, ...(title === undefined ? {} : { title }), ...(path === undefined ? {} : { path }) };
}

function errorSegment(event: RunEvent): ErrorSegment {
  const code = readString(event.payload, "code");
  const category = readString(event.payload, "category");
  const retryable = readBoolean(event.payload, "retryable");
  const upstreamStatus = readNumber(event.payload, "upstreamStatus");
  const providerCode = readString(event.payload, "providerCode");
  return {
    id: `error:${event.sequence}`,
    kind: "error",
    runId: event.runId,
    sequence: event.sequence,
    ...(event.timestamp === undefined ? {} : { timestamp: event.timestamp }),
    message: readString(event.payload, "message") ?? readString(event.payload, "reason") ?? "Run failed",
    ...(code === undefined ? {} : { code }),
    ...(category === undefined ? {} : { category }),
    ...(retryable === undefined ? {} : { retryable }),
    ...(upstreamStatus === undefined ? {} : { upstreamStatus }),
    ...(providerCode === undefined ? {} : { providerCode })
  };
}

function upsertSegment<TSegment extends TimelineSegment>(state: TimelineState, segment: TSegment): TimelineState {
  const exists = state.segmentsById[segment.id] !== undefined;
  return { ...state, segmentsById: { ...state.segmentsById, [segment.id]: segment }, orderedSegmentIds: exists ? state.orderedSegmentIds : [...state.orderedSegmentIds, segment.id] };
}

function messagePartId(event: RunEvent): string {
  return readCorrelation(event, "messagePartId") ?? readString(event.payload, "messagePartId") ?? `message_part_${event.sequence}`;
}

function readCorrelation(event: RunEvent, key: keyof NonNullable<RunEvent["correlation"]>): string | undefined {
  const found = event.correlation?.[key];
  return typeof found === "string" ? found : undefined;
}

function readToolCallPublicView(payload: JsonObject): ToolCallPublicView | undefined {
  const publicView = payload.publicView;
  if (!isRecord(publicView)) return undefined;
  const toolCallId = readString(publicView, "toolCallId");
  const displayName = readString(publicView, "displayName");
  const title = readString(publicView, "title");
  const summary = readString(publicView, "summary");
  const status = readString(publicView, "status");
  if (toolCallId === undefined || displayName === undefined || title === undefined || summary === undefined || status === undefined) return undefined;
  return publicView as unknown as ToolCallPublicView;
}

function fallbackToolPublicView(event: RunEvent, toolCallId: string): ToolCallPublicView {
  const toolName = readString(event.payload, "toolName");
  const title = fallbackToolTitle(toolName ?? "");
  return { toolCallId, ...(toolName === undefined ? {} : { toolName }), displayName: title, title, summary: title, status: event.type === "tool.call.denied" ? "denied" : event.type === "tool.call.failed" ? "failed" : event.type === "tool.call.completed" ? "succeeded" : "running", effect: "external", riskLevel: "low" };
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

function stripStats(state: RunLoopStripViewState): NonNullable<RunLoopStripViewState["stats"]> {
  return state.stats ?? { toolsUsed: 0, filesChanged: 0, approvalsPending: 0 };
}

function stripState(phase: RunLoopPhase, label: string, state: RunLoopStripViewState, options: { readonly detail?: string; readonly activeToolCallId?: string; readonly pendingConfirmationId?: string; readonly stats?: RunLoopStripViewState["stats"] } = {}): RunLoopStripViewState {
  const stats = options.stats ?? state.stats;
  return {
    phase,
    label,
    ...(options.detail === undefined ? {} : { detail: options.detail }),
    ...(options.activeToolCallId === undefined ? {} : { activeToolCallId: options.activeToolCallId }),
    ...(options.pendingConfirmationId === undefined ? {} : { pendingConfirmationId: options.pendingConfirmationId }),
    ...(stats === undefined ? {} : { stats })
  };
}

function reduceLoopPhaseChanged(state: RunLoopStripViewState, event: RunEvent): RunLoopStripViewState {
  const phase = readString(event.payload, "phase");
  const detail = readString(event.payload, "detail") ?? readString(event.payload, "message");
  if (phase === "thinking" || phase === "using_tools" || phase === "waiting_for_approval" || phase === "applying_changes" || phase === "done" || phase === "failed" || phase === "cancelled" || phase === "idle") {
    return stripState(phase, runLoopPhaseLabel(phase), state, { ...detailOption(detail), stats: stripStats(state) });
  }
  return state;
}

function detailOption(detail: string | undefined): { readonly detail: string } | Record<string, never> {
  return detail === undefined ? {} : { detail };
}

function runLoopPhaseLabel(phase: RunLoopPhase): string {
  if (phase === "thinking") return "Thinking";
  if (phase === "using_tools") return "Using tools";
  if (phase === "waiting_for_approval") return "Waiting for approval";
  if (phase === "applying_changes") return "Applying changes";
  if (phase === "done") return "Done";
  if (phase === "failed") return "Failed";
  if (phase === "cancelled") return "Cancelled";
  return "Idle";
}

function readToolLabel(event: RunEvent): string | undefined {
  const publicView = readJsonObject(event.payload, "publicView");
  return readString(publicView, "title") ?? readString(publicView, "summary") ?? readString(event.payload, "toolName");
}

function mergeToolPreview(current: ToolPreview | undefined, delta: ToolPreview): ToolPreview {
  if (current === undefined) return delta;
  return {
    ...current,
    ...delta,
    ...(delta.content === undefined ? {} : { content: `${current.content ?? ""}${delta.content}` }),
    ...(delta.stdoutPreview === undefined ? {} : { stdoutPreview: `${current.stdoutPreview ?? ""}${delta.stdoutPreview}` }),
    ...(delta.stderrPreview === undefined ? {} : { stderrPreview: `${current.stderrPreview ?? ""}${delta.stderrPreview}` })
  };
}

function mergeToolPreviewSnapshot(previous: ToolPreview | undefined, next: ToolPreview): ToolPreview {
  if (previous === undefined) return next;
  const content = richerSnapshotString(previous.content, next.content);
  const path = richerSnapshotString(previous.path, next.path);
  const stdoutPreview = richerSnapshotString(previous.stdoutPreview, next.stdoutPreview);
  const stderrPreview = richerSnapshotString(previous.stderrPreview, next.stderrPreview);
  const summaryItems = mergePreviewSummaryItems(previous.summaryItems, next.summaryItems);
  return {
    ...previous,
    ...next,
    ...(content === undefined ? {} : { content }),
    ...(path === undefined ? {} : { path }),
    ...(stdoutPreview === undefined ? {} : { stdoutPreview }),
    ...(stderrPreview === undefined ? {} : { stderrPreview }),
    ...(previous.lineCount === undefined && next.lineCount === undefined ? {} : { lineCount: Math.max(previous.lineCount ?? 0, next.lineCount ?? 0) }),
    ...(previous.byteSize === undefined && next.byteSize === undefined ? {} : { byteSize: Math.max(previous.byteSize ?? 0, next.byteSize ?? 0) }),
    ...(previous.truncated === undefined && next.truncated === undefined ? {} : { truncated: previous.truncated === true || next.truncated === true }),
    ...(summaryItems === undefined ? {} : { summaryItems })
  };
}

function richerSnapshotString(previous: string | undefined, next: string | undefined): string | undefined {
  if (next === undefined) return previous;
  if (previous === undefined || previous === next) return next;
  if (next.includes(previous)) return next;
  if (previous.includes(next)) return previous;
  return next;
}

function mergePreviewSummaryItems(previous: ToolPreview["summaryItems"], next: ToolPreview["summaryItems"]): ToolPreview["summaryItems"] {
  if (next === undefined) return previous;
  if (previous === undefined) return next;
  const merged = new Map(previous.map((item) => [item.label, item]));
  for (const item of next) merged.set(item.label, item);
  return [...merged.values()];
}

function isParsedRunEvent(value: ParsedRunEvent): value is RunEvent {
  return !("raw" in value);
}

function readString(value: unknown, key: string): string | undefined {
  if (!isRecord(value)) return undefined;
  const found = value[key];
  return typeof found === "string" ? found : undefined;
}

function readJsonObject(value: unknown, key: string): JsonObject | undefined {
  if (!isRecord(value)) return undefined;
  const found = value[key];
  return isRecord(found) ? found as JsonObject : undefined;
}

function readJsonArray(value: unknown, key: string): readonly JsonObject[] {
  if (!isRecord(value)) return [];
  const found = value[key];
  return Array.isArray(found) ? found.filter(isRecord).map((entry) => entry as JsonObject) : [];
}

function readNumber(value: unknown, key: string): number | undefined {
  if (!isRecord(value)) return undefined;
  const found = value[key];
  return typeof found === "number" ? found : undefined;
}

function readBoolean(value: unknown, key: string): boolean | undefined {
  if (!isRecord(value)) return undefined;
  const found = value[key];
  return typeof found === "boolean" ? found : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

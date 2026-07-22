# waggle-sdk Overview

`@crewbeelab/waggle-sdk` is Waggle's public integration contract surface. It is the only official TypeScript SDK and is designed for external products, CLI, Desktop, and Web clients that connect to the Control Plane over HTTP/SSE.

The repository is a single-package SDK repository. Public source lives directly under `src/`; `packages/` is reserved for a future multi-package split.

The SDK follows the Waggle product positioning baseline: Product Backend owns business data and final writes, Waggle owns Agent runtime governance, Tool Proxy is the only tool-call enforcement exit, and RunPermissionBoundary is the only formal per-run execution boundary. SDK validators intentionally reject deprecated boundary terms, mode-based AgentPackage routing, broad tool buckets, direct business-write grants, and public contracts that try to bypass Tool Proxy.

## Project-first external integration

External products should create or upsert a Project and then create runs using either `projectId` or inline `project` externalRef upsert. Ordinary public SDK inputs must not contain `workspaceId`, `defaultWorkspaceId`, or `workspaceViewId`.

```ts
import { createWaggleClient } from "@crewbeelab/waggle-sdk/client";

const client = createWaggleClient({ baseUrl: "https://waggle.example", auth: { type: "bearer", token } });

const { project } = await client.projects.upsert({
  displayName: "Honeydo default project",
  external: { provider: "honeydo", externalRef: "honeydo:user:yong:default" },
  templateId: "product-provider-default"
});

const run = await client.runs.create({
  projectId: project.projectId,
  agentPackageId: "honeydo.todo-manager", // optional; server resolves default when omitted
  agentId: "todo-lead", // optional package-scoped root agent
  actorRef: "user:yong",
  input: { task: "整理本周待办" },
  idempotencyKey: "honeydo:user:yong:msg:001"
});
```

The SDK passes `agentPackageId` and `agentId` through when supplied. Defaults are resolved by Control Plane from Project bindings, package `defaultAgentId`, or the built-in `waggle.default-assistant` package.

Session-bound runs also accept root-agent intent: `client.runs.createForSession({ sessionId, agentId, agentPackageId, input })`. Clients do not run a local tool loop. `client.runs.execute(runId)` asks Control Plane to drive the PI/OpenCode-style agent loop to terminal, with every tool call enforced by Waggle Tool Proxy / RunPermissionBoundary. `interactive.streamRun` and `interactive.watchRun` preserve product-visible SSE loop events such as `message.delta`, `message.completed`, `tool.call.started`, `tool.call.completed`, `tool.call.failed`, `permission.decision.recorded`, and `confirmation.requested`.

## Bounded message events (0.8.9)

Runtime message events use a bounded public projection. A text or thinking delta contains only `messageId`, `messagePartId`, `kind`, incremental `delta`, and `renderHint`; `message.completed` may add bounded `finalText`. Raw runtime `message`, `partial`, provider objects, tool `arguments`, `patchText`, command bodies, and environment values are not public RunEvent fields.

`OrderedRunEventQueue` now supports `allowSparseSequences`. The SDK timeline controller enables it because public sequences are immutable trace cursors and may skip internal or redacted events. HTTP and SSE remain ordered by sequence; consumers should resume from the last applied sequence and must not infer that every integer is product-visible.

Starting with SDK 0.8.21, `run.progress` exposes only the server-observed `phase` and `lastProgressAt`, while `ToolFailure` provides stable category, code, recovery action, retryability, and a redacted input fingerprint. Clients should feature-detect `capabilities.runProgress`, resume by sequence, and never parse failure message text or use the throttled public progress interval as a timeout clock.

Starting with SDK 0.8.22, `runs.governedEvidence(runId, options)` returns a typed, product-safe `GovernedRunEvidenceResponse`; `runs.governedEvidencePages()` follows its opaque cursor. The response contains stable outcome, validation, stage, approval/policy category, and Artifact/Changes resource summaries. It intentionally excludes prompts, raw trace, tool payloads, file content, commands, and internal execution identifiers. Treat Project/Session/Run scope as public resource locators, hide them in ordinary UI, and expect every page or subsequent Artifact/Changes open to be authorized again by the Control Plane.

Migration from 0.8.8:

- Read `payload.delta` and correlate by `payload.messagePartId`; do not inspect `payload.assistantMessageEvent` or `payload.message`.
- Use `payload.kind` to distinguish `text` and `thinking` parts.
- Render tools only from `payload.publicView` or the public tool-call detail/list APIs. Public tool-call lists no longer contain persistence `input` or `output`.
- Use `allowSparseSequences: true` when constructing an ordered queue directly for the public stream. `createRunTimelineController` already does this.

### Direct Mode shell previews

For projects created from `desktop-default`, governed `shell.exec` events and tool-call APIs expose a bounded, redacted `inputPreview` and `outputPreview`. The input preview may contain the command and working directory; the output preview may contain stdout, stderr, exit code, truncation state, and the public view duration. Control characters, ANSI sequences, configured secret fields, secret-shaped values, and sensitive command arguments are removed before projection. The ordinary public view does not advertise `show_full_output`; raw output remains a separately authorized developer API.

Projects outside Direct Mode retain Product Mode behavior: tool names, command details, shell output, and developer references are not exposed. Consumers must render the server-provided `publicView` rather than reconstructing it from raw fields.

The timeline reducer merges tool lifecycle views information-monotonically. A terminal event cannot discard a safe input preview received on the started event, and output deltas or terminal output enrich the same segment.

Starting with SDK 0.8.11, lifecycle `publicView.inputPreview` and `publicView.outputPreview` values are treated as idempotent snapshots. Repeated started/completed snapshots do not duplicate command or output text, richer safe fields are retained when a later snapshot is poorer, and only explicit `outputPreviewDelta` values are appended. This keeps full replay and SSE reconnect equivalent without guessing whether repeated text is legitimate content.

Starting with SDK 0.8.12, `PublicProjectView.workspaceSummary` carries the active filesystem binding's safe list projection. Its classification is `local_folder`, `managed_workspace`, `product_workspace`, or `unavailable`. Direct Mode may include a user-facing `displayPath`; Product Mode never receives host, container, canonical, state, policy, or credential binding fields. Clients can render and search a Project picker from `projects.list()` without a per-Project filesystem fanout, while the existing `projects.filesystem(projectId)` route remains available for detailed verification.

Starting with SDK 0.8.13, `PublicProjectSessionView.latestRunSummary` is the server-authoritative projection for Session lists. It uses `idle | running | waiting_for_approval | succeeded | failed | cancelled | expired`, includes latest Run activity and pending confirmation count, and lets a client render the page without calling `sessions.runs()` for every row. Absence remains accepted for compatibility with older Control Planes; clients should treat it as unknown and may use a targeted detail lookup.

## Session lifecycle

The public lifecycle is `active -> archived`. New code should call `client.projects.archiveSession(projectId, sessionId)` or `client.sessions.archive(sessionId)`. Deprecated `closeSession(...)` / `sessions.close(...)` methods are compatibility wrappers for older integrations and should not be used in UI copy or new product flows. `client.projects.listSessions(projectId)` returns active sessions by default; use `{ includeArchived: true }` for history views.

## Doctor and evidence

Use `runWaggleDoctor(client)` before a production rollout and `client.runs.evidence(runId)` / `interactive.fetchEvidence(runId)` for run inspection. Evidence is a governance export; it is not a business database payload and must remain redacted.

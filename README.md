# @crewbeelab/waggle-sdk

Official TypeScript SDK for Waggle's Project-first governed Agent Control Plane.

The SDK is the public integration layer for products such as Honeydo: create or upsert a `Project`, run an `AgentPackage`, stream `RunEvent`s, decide confirmations, fetch evidence, and run doctor diagnostics. External products do **not** need to pass or store `workspaceId`; Waggle manages Workspace, RunWorkspaceView, RunPermissionBoundary, Tool Proxy, Trace, Audit, and Evidence internally.

## Install

```bash
pnpm add @crewbeelab/waggle-sdk
```

## Honeydo-style managed Project run

```ts
import { createWaggleInteractiveClient } from "@crewbeelab/waggle-sdk/interactive";

const waggle = createWaggleInteractiveClient({
  apiBaseUrl: process.env.WAGGLE_URL ?? "http://127.0.0.1:8787",
  auth: { type: "bearer", token: process.env.WAGGLE_TOKEN ?? "dev" }
});

const project = await waggle.resolveProject({
  displayName: "Yong's Honeydo Project",
  templateId: "product-provider-default"
});

const run = await waggle.createRun({
  projectId: project.projectId,
  agentPackageId: "honeydo.todo-manager", // optional; omit for Control Plane default package
  agentId: "todo-lead", // optional package-scoped root agent
  actorRef: "user:yong",
  input: { task: "整理我本周的待办事项" },
  idempotencyKey: "honeydo:user:yong:msg:001"
});

for await (const state of waggle.watchRun(run.runId)) {
  console.log(state.status, state.lastSequence);
}

const evidence = await waggle.fetchEvidence(run.runId);
```

Run creation only transmits caller intent. If `agentPackageId` or `agentId` is omitted, Control Plane resolves the Project/default AgentPackage and package default Agent; the SDK does not fill `sample.assistant` locally.

## Models and reusable connections

Model Catalog is discovery metadata; Model Connection is an executable endpoint and credential binding. Frontends should load both in parallel after connecting to Waggle:

```ts
const [catalog, { modelConnections }] = await Promise.all([
  client.models.catalog(),
  client.models.connections()
]);

const connection = await client.models.saveConnection({
  displayName: "Team Z.ai",
  providerId: "zai",
  providerKind: "openai-chat-completions",
  scope: { type: "project", projectId },
  models: { "glm-5.1": { name: "GLM 5.1" } },
  defaultModelId: "glm-5.1",
  credential: { type: "env_ref", envKey: "ZAI_API_KEY" },
  source: "catalog",
  catalogVersion: catalog.version
});

await client.projects.createRun(projectId, {
  actorRef: "user:yong",
  input: { task: "Review the project" },
  modelRequest: { connectionId: connection.id, modelId: "glm-5.1" }
});

await client.models.setConnectionStatus(connection.id, "disabled");
```

`saveConnection` is an upsert: pass the same explicit `id` to replace Connection configuration while preserving its creation time. `setConnectionStatus` only enables or disables, and this release has no delete method. A Catalog provider may have multiple Connections, so UI state must key server rows by `connection.id` rather than deduplicating by `providerId`.

Persistent Connections accept environment references, external secret-manager references, or explicitly supported credentialless modes, not raw API keys. Server-to-server and Electron callers may continue to use run-scoped `inline_api_key` with `persist: false`. The SDK transports that request but does not store or resolve credentials.

For run creation:

- omit `modelRequest` to use the Control Plane default;
- send `connectionId`, optional `modelId`, and optional settings for a server Connection;
- never combine `connectionId` with provider, adapter, base URL, or credential fields;
- keep Catalog-only models disabled until a Connection exists.

Clients connecting to an older Control Plane may receive `404` for the model routes. They should preserve default/device model flows and hide server Catalog/Connection management. Current endpoint semantics, error codes, frontend merge rules, and security limitations are documented in Waggle's `docs/development/model-catalog-connections-requirements.md`.

## Governed Project files

Browser clients can list and preview files through Workspace Guard without receiving host paths or direct filesystem access:

```ts
const tree = await client.projects.files(projectId, {
  actorRef: "user:yong",
  path: ".",
  depth: 2,
  limit: 200
});

const preview = await client.projects.fileContent(projectId, {
  actorRef: "user:yong",
  path: "src/index.ts",
  startLine: 1,
  endLine: 200
});
```

Tree responses are paginated and bounded. Content responses are line/byte bounded. Project binding, actor Session, path traversal, ignored paths, and secret-file policies are enforced by Waggle; public failures use `denied`, `not_found`, `secret_redacted`, or `unavailable`.

Session-bound runs support the same root-agent intent via `client.runs.createForSession({ sessionId, agentId, agentPackageId, input })`. Waggle still owns execution: `/runs/:id/execute` drives the PI/OpenCode-style loop to terminal, all tools go through Waggle Tool Proxy and permission boundaries, and Desktop/product clients only send, stream, approve, and display. `watchRun` / `streamRun` pass through product-visible SSE events including `message.delta`, `message.completed`, `tool.call.started`, `tool.call.completed`, `tool.call.failed`, `permission.decision.recorded`, and `confirmation.requested`.

## Session lifecycle

Product/client code should use **Archive Session** semantics: `active -> archived`. Use `client.projects.archiveSession(projectId, sessionId)` or `client.sessions.archive(sessionId)`. `closeSession(...)` / `sessions.close(...)` remain deprecated compatibility wrappers only. Project session lists hide archived sessions by default; pass `{ includeArchived: true }` to include historical archived sessions.

## Subpaths

```text
@crewbeelab/waggle-sdk              browser-safe root exports
@crewbeelab/waggle-sdk/client       typed HTTP client
@crewbeelab/waggle-sdk/events       RunEvent parser/reducer helpers
@crewbeelab/waggle-sdk/interactive  Project/run/stream/confirmation/evidence helpers
@crewbeelab/waggle-sdk/view         Run inspector view models
@crewbeelab/waggle-sdk/doctor       compatibility/doctor diagnostics
@crewbeelab/waggle-sdk/node         node-only local project helpers
@crewbeelab/waggle-sdk/testing      fixtures and contract test helpers
```

## Boundary guarantees

- HTTP/SSE-first only; no in-process `ControlPlane.app.fetch` public transport.
- SDK does not import Waggle core/runtime/control-plane.
- SDK does not compile RunPermissionBoundary, replace Tool Proxy, execute tools, own business writes, or store raw secrets.
- Node helpers are isolated under `@crewbeelab/waggle-sdk/node`; browser-safe root exports do not expose local filesystem helpers.

Run `pnpm check` before publishing.

## Publishing

Releases follow the same tag-driven CI shape as CrewBee:

1. Ensure `package.json` has the release version.
2. Push a matching `vX.Y.Z` tag.
3. GitHub Actions runs checks, packs the SDK, smoke-tests the tarball, and publishes to npm with `--access public`.

The workflow expects an npm automation token in the repository secret `NODE_AUTH_TOKEN`.

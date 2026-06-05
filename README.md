# @waggle-ai/sdk

Official TypeScript SDK for Waggle's Project-first governed Agent Control Plane.

The SDK is the public integration layer for products such as Honeydo: create or upsert a `Project`, run an `AgentPackage`, stream `RunEvent`s, decide confirmations, fetch evidence, and run doctor diagnostics. External products do **not** need to pass or store `workspaceId`; Waggle manages Workspace, RunWorkspaceView, RunPermissionBoundary, Tool Proxy, Trace, Audit, and Evidence internally.

## Install

```bash
pnpm add @waggle-ai/sdk
```

## Honeydo-style managed Project run

```ts
import { createWaggleInteractiveClient } from "@waggle-ai/sdk/interactive";

const waggle = createWaggleInteractiveClient({
  apiBaseUrl: process.env.WAGGLE_URL ?? "http://127.0.0.1:8787",
  auth: { type: "bearer", token: process.env.WAGGLE_TOKEN ?? "dev" }
});

const project = await waggle.resolveProject({
  displayName: "Yong's Honeydo Project",
  kind: "managed_project",
  source: { type: "managed" }
});

const run = await waggle.createRun({
  projectId: project.projectId,
  agentPackageId: "honeydo.todo-manager",
  actorRef: "user:yong",
  input: { task: "整理我本周的待办事项" },
  idempotencyKey: "honeydo:user:yong:msg:001"
});

for await (const state of waggle.watchRun(run.runId)) {
  console.log(state.status, state.lastSequence);
}

const evidence = await waggle.fetchEvidence(run.runId);
```

## Subpaths

```text
@waggle-ai/sdk              browser-safe root exports
@waggle-ai/sdk/client       typed HTTP client
@waggle-ai/sdk/events       RunEvent parser/reducer helpers
@waggle-ai/sdk/interactive  Project/run/stream/confirmation/evidence helpers
@waggle-ai/sdk/view         Run inspector view models
@waggle-ai/sdk/doctor       compatibility/doctor diagnostics
@waggle-ai/sdk/node         node-only local project helpers
@waggle-ai/sdk/testing      fixtures and contract test helpers
```

## Boundary guarantees

- HTTP/SSE-first only; no in-process `ControlPlane.app.fetch` public transport.
- SDK does not import Waggle core/runtime/control-plane.
- SDK does not compile RunPermissionBoundary, replace Tool Proxy, execute tools, own business writes, or store raw secrets.
- Node helpers are isolated under `@waggle-ai/sdk/node`; browser-safe root exports do not expose local filesystem helpers.

Run `pnpm check` before publishing.

## Publishing

Releases follow the same tag-driven CI shape as CrewBee:

1. Ensure `package.json` has the release version.
2. Push a matching `vX.Y.Z` tag.
3. GitHub Actions runs checks, packs the SDK, smoke-tests the tarball, and publishes to npm with `--access public --provenance`.

The workflow expects an npm automation token in the repository secret `NODE_AUTH_TOKEN`.

import { createWaggleInteractiveClient, runWaggleDoctor } from "@crewbeelab/waggle-sdk";

const apiBaseUrl = process.env.WAGGLE_URL ?? "http://127.0.0.1:8787";
const token = process.env.WAGGLE_TOKEN;

const waggle = createWaggleInteractiveClient({
  apiBaseUrl,
  ...(token === undefined ? { auth: { type: "none" } } : { auth: { type: "bearer", token } })
});

const doctor = await runWaggleDoctor(waggle.sdk);
if (doctor.status === "error") {
  console.error(JSON.stringify(doctor, null, 2));
  process.exit(1);
}

const project = await waggle.sdk.projects.upsert({
  displayName: "Yong's Honeydo Project",
  kind: "managed_project",
  external: {
    provider: "honeydo",
    tenantRef: "honeydo-user-yong",
    projectRef: "default",
    externalRef: "honeydo:user:yong:default"
  },
  source: { type: "managed" },
  policy: {
    memorySharing: "within_project",
    artifactSharing: "within_project",
    defaultAccessMode: "staged_write",
    confirmation: { defaultDecision: "ask", destructiveWrite: "ask", shellCommand: "deny", businessEffect: "ask" },
    capabilities: { filesystem: "staged_write", shell: "deny", network: "product_only" }
  }
});

const run = await waggle.createRun({
  projectId: project.project.projectId,
  agentPackageId: process.env.WAGGLE_AGENT_PACKAGE_ID ?? "honeydo.todo-manager",
  actorRef: "user:yong",
  input: { task: "整理我本周的待办事项" },
  idempotencyKey: "honeydo:user:yong:msg:001"
});

console.log(`Created run ${run.runId}`);
for await (const state of waggle.watchRun(run.runId)) {
  console.log(`${state.status} seq=${state.lastSequence}`);
}

const evidence = await waggle.fetchEvidence(run.runId);
console.log(JSON.stringify({ runId: run.runId, events: evidence.events.length, confirmations: evidence.confirmations.length }, null, 2));

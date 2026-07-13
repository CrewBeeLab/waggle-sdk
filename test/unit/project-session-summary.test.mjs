import assert from "node:assert/strict";
import test from "node:test";
import { validateProjectSessionsResponse, validatePublicProjectSessionView } from "../../src/validators/index.ts";

const session = {
  sessionId: "session_1",
  id: "session_1",
  projectId: "project_1",
  actorUserId: "user_1",
  packageRef: { id: "package_1", version: "1.0.0" },
  status: "active",
  environmentId: "environment_1",
  createdAt: "2026-07-13T01:00:00.000Z",
  updatedAt: "2026-07-13T01:01:00.000Z"
};

test("Session validators accept legacy responses and every public latest Run state", () => {
  assert.equal(validatePublicProjectSessionView(session).ok, true);
  for (const status of ["idle", "running", "waiting_for_approval", "succeeded", "failed", "cancelled", "expired"]) {
    const latestRunSummary = {
      ...(status === "idle" ? {} : { runId: `run_${status}` }),
      status,
      updatedAt: "2026-07-13T02:00:00.000Z",
      pendingConfirmationCount: status === "waiting_for_approval" ? 1 : 0
    };
    assert.equal(validatePublicProjectSessionView({ ...session, latestRunSummary }).ok, true, status);
  }
});

test("Session validators reject malformed summaries and locate errors in a list", () => {
  const invalid = {
    ...session,
    latestRunSummary: { status: "working", updatedAt: "", pendingConfirmationCount: -1 }
  };
  const report = validateProjectSessionsResponse({ projectId: "project_1", sessions: [session, invalid] });
  assert.equal(report.ok, false);
  assert.equal(report.diagnostics.every((diagnostic) => diagnostic.path.startsWith("$.sessions[1].latestRunSummary")), true);
  assert.ok(report.diagnostics.some((diagnostic) => diagnostic.code === "WAGGLE_PROJECT_SESSION_RUN_STATUS"));
  assert.ok(report.diagnostics.some((diagnostic) => diagnostic.code === "WAGGLE_PROJECT_SESSION_PENDING_CONFIRMATIONS"));
});

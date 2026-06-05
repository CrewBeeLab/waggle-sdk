import type { WaggleClient, WaggleCompatibilityCheckResult } from "../client/index.js";
import { sdkCompatibility } from "../internal/compatibility.js";

export type WaggleDoctorStatus = "ok" | "warning" | "error";

export interface WaggleDoctorDiagnostic {
  readonly level: WaggleDoctorStatus;
  readonly code: string;
  readonly message: string;
  readonly suggestion?: string;
}

export interface WaggleDoctorReport {
  readonly status: WaggleDoctorStatus;
  readonly sdkVersion: string;
  readonly generatedFromProtocolSha: string;
  readonly compatibility?: WaggleCompatibilityCheckResult;
  readonly bootstrap?: unknown;
  readonly clientCompatibility?: unknown;
  readonly health?: unknown;
  readonly serverDoctor?: unknown;
  readonly projectDoctor?: unknown;
  readonly diagnostics: readonly WaggleDoctorDiagnostic[];
}

export interface RunWaggleDoctorOptions {
  readonly projectId?: string;
  readonly strictProtocolSha?: boolean;
}

export async function runWaggleDoctor(client: WaggleClient, options: RunWaggleDoctorOptions = {}): Promise<WaggleDoctorReport> {
  const diagnostics: WaggleDoctorDiagnostic[] = [];
  const projectId = options.projectId;
  const compatibilityOptions = options.strictProtocolSha === undefined ? {} : { strictProtocolSha: options.strictProtocolSha };
  const [bootstrap, clientCompatibility, health, compatibility, serverDoctor, projectDoctor] = await Promise.all([
    safe(() => client.client.bootstrap()),
    safe(() => client.client.compatibility()),
    safe(() => client.health.get()),
    safe(() => client.compatibility.check(compatibilityOptions)),
    safe(() => client.doctor.get()),
    projectId === undefined ? Promise.resolve(undefined) : safe(() => client.doctor.project(projectId))
  ]);

  addResultDiagnostic(diagnostics, "WAGGLE_BOOTSTRAP_UNAVAILABLE", bootstrap, "Control Plane bootstrap endpoint is unavailable.", "Check server URL, auth token, and Control Plane process status.");
  addResultDiagnostic(diagnostics, "WAGGLE_CLIENT_COMPATIBILITY_UNAVAILABLE", clientCompatibility, "Client compatibility endpoint is unavailable.", "Upgrade Waggle Control Plane or verify /waggle/v1/client/compatibility is routed.");
  addResultDiagnostic(diagnostics, "WAGGLE_HEALTH_UNAVAILABLE", health, "Control Plane health endpoint is unavailable.", "Check server URL, auth token, and storage connectivity.");
  addResultDiagnostic(diagnostics, "WAGGLE_DOCTOR_UNAVAILABLE", serverDoctor, "Server doctor endpoint is unavailable.", "Upgrade Waggle Control Plane or use client compatibility output as fallback.");
  if (projectId !== undefined) addResultDiagnostic(diagnostics, "WAGGLE_PROJECT_DOCTOR_UNAVAILABLE", projectDoctor, "Project doctor endpoint is unavailable.", "Verify the project exists and the server supports Project-first doctor diagnostics.");

  const compatibilityValue = compatibility.ok ? compatibility.value : undefined;
  if (compatibilityValue !== undefined) {
    for (const issue of compatibilityValue.issues) diagnostics.push({ level: "error", code: "WAGGLE_COMPATIBILITY_ERROR", message: issue, suggestion: "Use a compatible @waggle-ai/sdk and Control Plane protocol version." });
    for (const warning of compatibilityValue.warnings) diagnostics.push({ level: "warning", code: "WAGGLE_COMPATIBILITY_WARNING", message: warning });
  }

  return {
    status: summarizeDiagnostics(diagnostics),
    sdkVersion: sdkCompatibility.sdkVersion,
    generatedFromProtocolSha: sdkCompatibility.generatedFromProtocolSha,
    ...(compatibilityValue === undefined ? {} : { compatibility: compatibilityValue }),
    ...(bootstrap.ok ? { bootstrap: bootstrap.value } : {}),
    ...(clientCompatibility.ok ? { clientCompatibility: clientCompatibility.value } : {}),
    ...(health.ok ? { health: health.value } : {}),
    ...(serverDoctor.ok ? { serverDoctor: serverDoctor.value } : {}),
    ...(projectDoctor !== undefined && projectDoctor.ok ? { projectDoctor: projectDoctor.value } : {}),
    diagnostics
  };
}

type SafeResult<T> = { readonly ok: true; readonly value: T } | { readonly ok: false; readonly error: unknown };

async function safe<T>(operation: () => Promise<T>): Promise<SafeResult<T>> {
  try {
    return { ok: true, value: await operation() };
  } catch (error) {
    return { ok: false, error };
  }
}

function addResultDiagnostic(diagnostics: WaggleDoctorDiagnostic[], code: string, result: SafeResult<unknown> | undefined, message: string, suggestion: string): void {
  if (result === undefined || result.ok) return;
  const errorMessage = result.error instanceof Error ? `${message} ${result.error.message}` : message;
  diagnostics.push({ level: "warning", code, message: errorMessage, suggestion });
}

function summarizeDiagnostics(diagnostics: readonly WaggleDoctorDiagnostic[]): WaggleDoctorStatus {
  if (diagnostics.some((diagnostic) => diagnostic.level === "error")) return "error";
  if (diagnostics.some((diagnostic) => diagnostic.level === "warning")) return "warning";
  return "ok";
}

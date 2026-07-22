import type {
  ActiveTaskSnapshotResponse,
  AgentPackageVersionSource,
  AgentPackageVersion,
  AgentRunResponse,
  CallbackDeliveriesResponse,
  CallbackDeliveryResult,
  AgentSessionResponse,
  ClientBootstrapResponse,
  ClientCompatibilityResponse,
  ConfirmationDecisionRequest,
  ConfirmationResult,
  CapabilityDefinitionsResponse,
  CreateProjectCapabilityBindingRequest,
  CreateModelConnectionRequest,
  CreateProviderAvailabilityRequest,
  CreateProviderInstallationRequest,
  CreateProjectSessionRequest,
  CreateProjectRequest,
  CreateProjectAgentPackageBindingRequest,
  CreateProjectRunRequest,
  CreateSessionProviderProfileRequest,
  CreateSessionRunRequest,
  CreateAgentSessionRequest,
  JsonObject,
  GovernedEvidenceOptions,
  GovernedRunEvidenceResponse,
  ListProjectSessionsOptions,
  ListProjectsRequest,
  ListProjectsResponse,
  ModelCatalog,
  ModelConnection,
  ModelConnectionsResponse,
  PatchProjectRequest,
  PatchProjectCapabilityBindingRequest,
  PatchProviderAvailabilityRequest,
  PermissionExplainRequest,
  ProductIntegrationManifest,
  ProviderBundle,
  ContextDefinition,
  ContextDefinitionsValidationResponse,
  ProviderBundleRegistryRecord,
  ProviderBundlesResponse,
  ProviderContextsResponse,
  ProviderAvailability,
  ProviderAvailabilityResponse,
  ProviderInstallation,
  ProviderInstallationsResponse,
  ProviderToolsResponse,
  ProjectArtifactsResponse,
  ProjectArtifactsOptions,
  ProjectArtifactContentOptions,
  ProjectArtifactContentResponse,
  ProjectFileContentOptions,
  ProjectFileContentResponse,
  ProjectFilesOptions,
  ProjectFilesResponse,
  ProjectCapabilityBindingResponse,
  ProjectCapabilityBindingsResponse,
  ProjectFilesystemResponse,
  ProjectFilesystemVerificationResponse,
  ProjectRunResponse,
  ProjectResponse,
  ProjectSessionsResponse,
  ProjectTemplate,
  ProjectTemplatePreviewRequest,
  ProjectTemplatePreviewResponse,
  ProjectTemplatesResponse,
  ProjectAgentPackageBindingResponse,
  PublicProjectView,
  RunConfirmationsResponse,
  RunDiffFileResponse,
  RunDiffResponse,
  RunEvent,
  RunEventsResponse,
  RunPermissionsResponse,
  RunProviderSurfaceExplainResponse,
  RunProviderSurfaceResponse,
  RunModelSurfaceExplainResponse,
  RunModelSurfaceResponse,
  SessionProviderProfile,
  ReleaseAgentPackageRequest,
  RunPermissionBoundaryView,
  TaskAttentionFeedResponse,
  ToolCallPublicView,
  ToolDefinition
} from "../contracts/index.js";
import { parseRunEvent, type ParsedRunEvent } from "../events/index.js";
import { WaggleValidationError } from "../errors/index.js";
import { sdkCompatibility, type WaggleSdkCompatibility } from "../internal/compatibility.js";
import { createWaggleClientTransport } from "./client-transport.js";

export { waggleClientResourceRoutes } from "./resource-routes.js";
export type { WaggleClientResourceRoute, WaggleClientRouteMethod } from "./resource-routes.js";

export interface WaggleClientOptions {
  baseUrl: string;
  auth?: { type: "bearer"; token: string } | { type: "none" };
  /**
   * Test/polyfill/instrumentation hook only. This is not an official embedded
   * local transport and must not be used to call ControlPlane.app.fetch.
   */
  fetch?: typeof globalThis.fetch;
  signal?: AbortSignal;
  timeout?: number;
  maxRetries?: number;
  retryDelayMs?: number;
  responseStyle?: "data";
  userAgent?: string;
  logLevel?: "silent" | "error" | "warn" | "info" | "debug";
}

export interface WaggleCompatibilityCheckOptions {
  readonly strictProtocolSha?: boolean;
}

export interface WaggleCompatibilityResponse {
  waggleVersion: string;
  apiVersion: string;
  protocolVersion: string;
  protocolSha?: string;
  recommendedSdk: string;
  supportedSdkRanges?: readonly string[];
  status?: "compatible" | "incompatible" | "unknown";
}

export interface WaggleCompatibilityCheckResult {
  readonly compatible: boolean;
  readonly server: WaggleCompatibilityResponse;
  readonly sdk: WaggleSdkCompatibility;
  readonly issues: readonly string[];
  readonly warnings: readonly string[];
}

export interface RunEventsOptions {
  readonly afterSequence?: number;
  readonly fromSequence?: number;
  readonly limit?: number;
  readonly visibility?: "user" | "developer" | "audit" | "product" | "dev_console" | "internal";
  readonly includeDeveloperEvents?: boolean;
  readonly includeUnknown?: boolean;
}

export interface RunEventStreamPathOptions extends RunEventsOptions {
  readonly eventName?: "typed" | "legacy";
}

export interface TaskAttentionFeedOptions {
  readonly afterCursor?: string;
  readonly limit?: number;
  /** Optional narrowing hint; server authentication remains authoritative. */
  readonly actorRef?: string;
}

export interface ActiveTaskSnapshotOptions {
  readonly cursor?: string;
  readonly limit?: number;
  /** Optional narrowing hint; server authentication remains authoritative. */
  readonly actorRef?: string;
}

export interface WaggleClient {
  readonly client: { bootstrap(): Promise<ClientBootstrapResponse>; compatibility(): Promise<ClientCompatibilityResponse> };
  readonly doctor: { get(): Promise<JsonObject>; project(projectId: string): Promise<JsonObject> };
  readonly callbacks: { listDeliveries(): Promise<CallbackDeliveriesResponse>; deliverNext(): Promise<CallbackDeliveryResult> };
  readonly health: { get(): Promise<JsonObject> };
  readonly activeTasks: {
    list(options?: ActiveTaskSnapshotOptions): Promise<ActiveTaskSnapshotResponse>;
    pages(options?: ActiveTaskSnapshotOptions): AsyncIterable<ActiveTaskSnapshotResponse>;
  };
  readonly attention: {
    list(options?: TaskAttentionFeedOptions): Promise<TaskAttentionFeedResponse>;
    pages(options?: TaskAttentionFeedOptions): AsyncIterable<TaskAttentionFeedResponse>;
  };
  readonly compatibility: { get(): Promise<WaggleCompatibilityResponse>; check(options?: WaggleCompatibilityCheckOptions): Promise<WaggleCompatibilityCheckResult> };
  readonly protocol: { get(): Promise<JsonObject>; openapi(): Promise<JsonObject>; schema(name: string): Promise<JsonObject> };
  readonly templates: {
    list(): Promise<ProjectTemplatesResponse>;
    get(templateId: string): Promise<ProjectTemplate>;
    preview(templateId: string, request?: ProjectTemplatePreviewRequest): Promise<ProjectTemplatePreviewResponse>;
  };
  readonly capabilities: {
    list(): Promise<CapabilityDefinitionsResponse>;
    get(providerId: string): Promise<JsonObject>;
    validate(request: CreateProjectCapabilityBindingRequest): Promise<JsonObject>;
  };
  readonly traces: { get(runId: string): Promise<JsonObject> };
  readonly audits: { get(runId: string): Promise<JsonObject> };
  readonly projects: {
    list(options?: ListProjectsRequest): Promise<ListProjectsResponse>;
    create(request: CreateProjectRequest): Promise<ProjectResponse>;
    upsert(request: CreateProjectRequest): Promise<ProjectResponse & { status?: "created" | "updated" }>;
    get(projectId: string): Promise<ProjectResponse>;
    patch(projectId: string, request: PatchProjectRequest): Promise<ProjectResponse>;
    archive(projectId: string): Promise<ProjectResponse>;
    doctor(projectId: string): Promise<JsonObject>;
    capabilities(projectId: string): Promise<ProjectCapabilityBindingsResponse>;
    bindCapability(projectId: string, request: CreateProjectCapabilityBindingRequest): Promise<ProjectCapabilityBindingResponse>;
    patchCapability(projectId: string, bindingId: string, request: PatchProjectCapabilityBindingRequest): Promise<ProjectCapabilityBindingResponse>;
    disableCapability(projectId: string, bindingId: string): Promise<ProjectCapabilityBindingResponse>;
    filesystem(projectId: string): Promise<ProjectFilesystemResponse>;
    files(projectId: string, options: ProjectFilesOptions): Promise<ProjectFilesResponse>;
    fileContent(projectId: string, options: ProjectFileContentOptions): Promise<ProjectFileContentResponse>;
    bindFilesystem(projectId: string, request: CreateProjectRequest["filesystem"]): Promise<ProjectFilesystemVerificationResponse>;
    verifyFilesystem(projectId: string, request?: CreateProjectRequest["filesystem"]): Promise<ProjectFilesystemVerificationResponse>;
    agentPackages(projectId: string): Promise<JsonObject>;
    bindAgentPackage(projectId: string, request: CreateProjectAgentPackageBindingRequest): Promise<ProjectAgentPackageBindingResponse>;
    artifacts(projectId: string, options?: ProjectArtifactsOptions): Promise<ProjectArtifactsResponse>;
    artifactPages(projectId: string, options?: ProjectArtifactsOptions): AsyncIterable<ProjectArtifactsResponse>;
    artifactContent(projectId: string, artifactId: string, options: ProjectArtifactContentOptions): Promise<ProjectArtifactContentResponse>;
    createSession(projectId: string, request: CreateProjectSessionRequest): Promise<JsonObject>;
    listSessions(projectId: string, options?: ListProjectSessionsOptions): Promise<ProjectSessionsResponse>;
    getSession(projectId: string, sessionId: string): Promise<JsonObject>;
    archiveSession(projectId: string, sessionId: string, body?: JsonObject): Promise<JsonObject>;
    /** @deprecated Use archiveSession(). */
    closeSession(projectId: string, sessionId: string, body?: JsonObject): Promise<JsonObject>;
    createRun(projectId: string, request: Omit<CreateProjectRunRequest, "projectId">): Promise<ProjectRunResponse>;
  };
  readonly productIntegrations: {
    create(manifest: ProductIntegrationManifest): Promise<JsonObject>;
    get(productId: string): Promise<JsonObject>;
    list(): Promise<JsonObject>;
    patch(productId: string, request: Partial<ProductIntegrationManifest>): Promise<JsonObject>;
    verify(productId: string): Promise<JsonObject>;
    tools(productId: string): Promise<JsonObject>;
    disable(productId: string): Promise<JsonObject>;
  };
  readonly providers: {
    readonly bundles: {
      create(bundle: ProviderBundle): Promise<ProviderBundleRegistryRecord>;
      list(): Promise<ProviderBundlesResponse>;
      get(providerId: string): Promise<ProviderBundleRegistryRecord>;
    };
    readonly installations: {
      create(request: CreateProviderInstallationRequest): Promise<ProviderInstallation>;
      list(): Promise<ProviderInstallationsResponse>;
      get(installationId: string): Promise<ProviderInstallation>;
      verify(installationId: string): Promise<ProviderInstallation>;
      suspend(installationId: string): Promise<ProviderInstallation>;
      deprecate(installationId: string): Promise<ProviderInstallation>;
    };
    readonly availability: {
      create(request: CreateProviderAvailabilityRequest): Promise<ProviderAvailability>;
      list(options?: { readonly scopeType?: string; readonly scopeRef?: string }): Promise<ProviderAvailabilityResponse>;
      patch(availabilityId: string, request: PatchProviderAvailabilityRequest): Promise<ProviderAvailability>;
      disable(availabilityId: string): Promise<ProviderAvailability>;
    };
    registerBundle(bundle: ProviderBundle): Promise<ProviderBundleRegistryRecord>;
    listBundles(): Promise<ProviderBundlesResponse>;
    getBundle(providerId: string): Promise<ProviderBundleRegistryRecord>;
    tools(providerId: string): Promise<ProviderToolsResponse>;
    contexts(providerId: string): Promise<ProviderContextsResponse>;
    validateContext(context: ContextDefinition | readonly ContextDefinition[]): Promise<ContextDefinitionsValidationResponse>;
  };
  readonly models: {
    catalog(): Promise<ModelCatalog>;
    connections(): Promise<ModelConnectionsResponse>;
    connection(connectionId: string): Promise<ModelConnection>;
    saveConnection(request: CreateModelConnectionRequest): Promise<ModelConnection>;
    setConnectionStatus(connectionId: string, status: "active" | "disabled"): Promise<ModelConnection>;
  };
  readonly agentPackages: {
    create(packageManifest: JsonObject): Promise<JsonObject>;
    get(packageId: string): Promise<JsonObject>;
    list(): Promise<JsonObject>;
    listVersions(packageId: string): Promise<{ readonly versions: readonly AgentPackageVersion[] }>;
    getVersion(packageId: string, version: string): Promise<AgentPackageVersion>;
    createVersion(packageId: string, source: AgentPackageVersionSource): Promise<JsonObject>;
    validateVersion(packageId: string, version: string): Promise<JsonObject>;
    runEval(packageId: string, version: string, body?: JsonObject): Promise<JsonObject>;
    release(packageId: string, version: string, body: ReleaseAgentPackageRequest): Promise<JsonObject>;
    rollback(packageId: string, version: string, body?: JsonObject): Promise<JsonObject>;
    deprecate(packageId: string, version: string, body?: JsonObject): Promise<JsonObject>;
  };
  readonly tools: {
    list(): Promise<JsonObject>;
    get(toolName: string): Promise<ToolDefinition>;
    validate(tool: ToolDefinition): Promise<JsonObject>;
    explainPermission(request: PermissionExplainRequest): Promise<JsonObject>;
  };
  readonly sessions: {
    create(request: CreateAgentSessionRequest): Promise<AgentSessionResponse>;
    get(sessionId: string): Promise<JsonObject>;
    update(sessionId: string, patch: JsonObject): Promise<JsonObject>;
    messages(sessionId: string): Promise<JsonObject>;
    summary(sessionId: string): Promise<JsonObject>;
    environment(sessionId: string): Promise<JsonObject>;
    runs(sessionId: string): Promise<JsonObject>;
    sessionWorld(sessionId: string): Promise<JsonObject>;
    createProviderProfile(sessionId: string, request: CreateSessionProviderProfileRequest): Promise<SessionProviderProfile>;
    getProviderProfile(sessionId: string): Promise<SessionProviderProfile>;
    compact(sessionId: string, body?: JsonObject): Promise<JsonObject>;
    archive(sessionId: string, body?: JsonObject): Promise<JsonObject>;
    /** @deprecated Use archive(). */
    close(sessionId: string, body?: JsonObject): Promise<JsonObject>;
  };
  readonly runs: {
    create(request: CreateProjectRunRequest): Promise<ProjectRunResponse>;
    createForSession(request: CreateSessionRunRequest): Promise<AgentRunResponse>;
    get(runId: string): Promise<JsonObject>;
    cancel(runId: string, body?: JsonObject): Promise<JsonObject>;
    execute(runId: string, body?: JsonObject): Promise<JsonObject>;
    events(runId: string, options?: RunEventsOptions): AsyncIterable<ParsedRunEvent>;
    eventStreamPath(runId: string, afterSequenceOrOptions?: number | RunEventStreamPathOptions): string;
    trace(runId: string): Promise<JsonObject>;
    audit(runId: string): Promise<JsonObject>;
    evidence(runId: string): Promise<JsonObject>;
    governedEvidence(runId: string, options?: GovernedEvidenceOptions): Promise<GovernedRunEvidenceResponse>;
    governedEvidencePages(runId: string, options?: GovernedEvidenceOptions): AsyncIterable<GovernedRunEvidenceResponse>;
    toolCalls(runId: string): Promise<JsonObject>;
    toolCall(runId: string, toolCallId: string): Promise<ToolCallPublicView>;
    toolCallOutput(runId: string, toolCallId: string): Promise<JsonObject>;
    rawToolOutput(runId: string, toolCallId: string): Promise<JsonObject>;
    diff(runId: string, diffId: string): Promise<RunDiffResponse>;
    diffFile(runId: string, diffId: string, path: string): Promise<RunDiffFileResponse>;
    permissionDecisions(runId: string): Promise<JsonObject>;
    permissions(runId: string): Promise<RunPermissionsResponse>;
    explainPermission(runId: string, request: PermissionExplainRequest): Promise<JsonObject>;
    runPermissionBoundary(runId: string): Promise<RunPermissionBoundaryView>;
    providerSurface(runId: string): Promise<RunProviderSurfaceResponse>;
    providerSurfaceExplain(runId: string): Promise<RunProviderSurfaceExplainResponse>;
    runModelSurface(runId: string): Promise<RunModelSurfaceResponse>;
    runModelSurfaceExplain(runId: string): Promise<RunModelSurfaceExplainResponse>;
    confirm(runId: string, body: ConfirmationResult): Promise<JsonObject>;
    confirmations(runId: string): Promise<RunConfirmationsResponse>;
    confirmLegacy(runId: string, body: ConfirmationResult): Promise<JsonObject>;
    decideConfirmation(runId: string, confirmationId: string, body: ConfirmationDecisionRequest): Promise<JsonObject>;
  };
  readonly confirmations: {
    get(confirmationId: string): Promise<JsonObject>;
    decide(confirmationId: string, body: ConfirmationDecisionRequest): Promise<JsonObject>;
  };
  readonly explain: {
    permission(request: PermissionExplainRequest): Promise<JsonObject>;
    runPermissionBoundary(request: JsonObject): Promise<JsonObject>;
    sandbox(request: JsonObject): Promise<JsonObject>;
    scheduler(request: JsonObject): Promise<JsonObject>;
    sessionWorld(request: JsonObject): Promise<JsonObject>;
    toolCall(request: JsonObject): Promise<JsonObject>;
  };
}

export function createWaggleClient(options: WaggleClientOptions): WaggleClient {
  const transport = createWaggleClientTransport(options);
  const get = <TResponse>(path: string): Promise<TResponse> => transport.request<TResponse>("GET", path);
  const post = <TResponse>(path: string, body?: unknown): Promise<TResponse> => transport.request<TResponse>("POST", path, body);
  const patch = <TResponse>(path: string, body: unknown): Promise<TResponse> => transport.request<TResponse>("PATCH", path, body);

  return {
    client: {
      bootstrap: () => get<ClientBootstrapResponse>("/waggle/v1/client/bootstrap"),
      compatibility: () => get<ClientCompatibilityResponse>("/waggle/v1/client/compatibility"),
    },
    doctor: {
      get: () => get<JsonObject>("/waggle/v1/doctor"),
      project: (projectId) => get<JsonObject>(`/waggle/v1/projects/${encode(projectId)}/doctor`),
    },
    callbacks: {
      listDeliveries: () => get<CallbackDeliveriesResponse>("/waggle/v1/callback-deliveries"),
      deliverNext: () => post<CallbackDeliveryResult>("/waggle/v1/callback-deliveries/deliver-next"),
    },
    health: { get: () => get<JsonObject>("/waggle/v1/health") },
    activeTasks: {
      list: (activeTaskOptions) => get<ActiveTaskSnapshotResponse>(`/waggle/v1/active-tasks${activeTaskSnapshotQuery(activeTaskOptions)}`),
      pages: (activeTaskOptions) => listActiveTaskPages(get, activeTaskOptions)
    },
    attention: {
      list: (attentionOptions) => get<TaskAttentionFeedResponse>(`/waggle/v1/attention${attentionFeedQuery(attentionOptions)}`),
      pages: (attentionOptions) => listAttentionPages(get, attentionOptions)
    },
    compatibility: {
      get: () => get<WaggleCompatibilityResponse>("/waggle/v1/compatibility"),
      check: async (checkOptions) => evaluateCompatibility(await get<WaggleCompatibilityResponse>("/waggle/v1/compatibility"), checkOptions),
    },
    traces: { get: (runId) => get<JsonObject>(`/waggle/v1/runs/${encode(runId)}/trace`) },
    audits: { get: (runId) => get<JsonObject>(`/waggle/v1/runs/${encode(runId)}/audit`) },
    protocol: {
      get: () => get<JsonObject>("/waggle/v1/protocol"),
      openapi: () => get<JsonObject>("/waggle/v1/openapi.json"),
      schema: (name) => get<JsonObject>(`/waggle/v1/schemas/${encode(name)}.json`),
    },
    templates: {
      list: () => get<ProjectTemplatesResponse>("/waggle/v1/project-templates"),
      get: (templateId) => get<ProjectTemplate>(`/waggle/v1/project-templates/${encode(templateId)}`),
      preview: (templateId, templateRequest) => post<ProjectTemplatePreviewResponse>(`/waggle/v1/project-templates/${encode(templateId)}/preview`, templateRequest ?? {}),
    },
    capabilities: {
      list: () => get<CapabilityDefinitionsResponse>("/waggle/v1/capabilities"),
      get: (providerId) => get<JsonObject>(`/waggle/v1/capabilities/${encode(providerId)}`),
      validate: (capabilityRequest) => post<JsonObject>("/waggle/v1/capabilities/validate", capabilityRequest),
    },
    productIntegrations: {
      create: (manifest) => post<JsonObject>("/waggle/v1/product-integrations", manifest),
      get: (productId) => get<JsonObject>(`/waggle/v1/product-integrations/${encode(productId)}`),
      list: () => get<JsonObject>("/waggle/v1/product-integrations"),
      patch: (productId, integrationPatch) => patch<JsonObject>(`/waggle/v1/product-integrations/${encode(productId)}`, integrationPatch),
      verify: (productId) => post<JsonObject>(`/waggle/v1/product-integrations/${encode(productId)}/verify`),
      tools: (productId) => get<JsonObject>(`/waggle/v1/product-integrations/${encode(productId)}/tools`),
      disable: (productId) => post<JsonObject>(`/waggle/v1/product-integrations/${encode(productId)}/disable`),
    },
    providers: {
      bundles: {
        create: (bundle) => post<ProviderBundleRegistryRecord>("/waggle/v1/providers/bundles", bundle),
        list: () => get<ProviderBundlesResponse>("/waggle/v1/providers/bundles"),
        get: (providerId) => get<ProviderBundleRegistryRecord>(`/waggle/v1/providers/bundles/${encode(providerId)}`),
      },
      installations: {
        create: (installationRequest) => post<ProviderInstallation>("/waggle/v1/providers/installations", installationRequest),
        list: () => get<ProviderInstallationsResponse>("/waggle/v1/providers/installations"),
        get: (installationId) => get<ProviderInstallation>(`/waggle/v1/providers/installations/${encode(installationId)}`),
        verify: (installationId) => post<ProviderInstallation>(`/waggle/v1/providers/installations/${encode(installationId)}/verify`),
        suspend: (installationId) => post<ProviderInstallation>(`/waggle/v1/providers/installations/${encode(installationId)}/suspend`),
        deprecate: (installationId) => post<ProviderInstallation>(`/waggle/v1/providers/installations/${encode(installationId)}/deprecate`),
      },
      availability: {
        create: (availabilityRequest) => post<ProviderAvailability>("/waggle/v1/provider-availability", availabilityRequest),
        list: (availabilityOptions) => get<ProviderAvailabilityResponse>(`/waggle/v1/provider-availability${providerAvailabilityQuery(availabilityOptions)}`),
        patch: (availabilityId, availabilityPatch) => patch<ProviderAvailability>(`/waggle/v1/provider-availability/${encode(availabilityId)}`, availabilityPatch),
        disable: (availabilityId) => post<ProviderAvailability>(`/waggle/v1/provider-availability/${encode(availabilityId)}/disable`),
      },
      registerBundle: (bundle) => post<ProviderBundleRegistryRecord>("/waggle/v1/providers/bundles", bundle),
      listBundles: () => get<ProviderBundlesResponse>("/waggle/v1/providers/bundles"),
      getBundle: (providerId) => get<ProviderBundleRegistryRecord>(`/waggle/v1/providers/bundles/${encode(providerId)}`),
      tools: (providerId) => get<ProviderToolsResponse>(`/waggle/v1/providers/${encode(providerId)}/tools`),
      contexts: (providerId) => get<ProviderContextsResponse>(`/waggle/v1/providers/${encode(providerId)}/contexts`),
      validateContext: (context) => post<ContextDefinitionsValidationResponse>("/waggle/v1/contexts/validate", { contexts: Array.isArray(context) ? context : [context] }),
    },
    models: {
      catalog: () => get<ModelCatalog>("/waggle/v1/model-catalog"),
      connections: () => get<ModelConnectionsResponse>("/waggle/v1/model-connections"),
      connection: (connectionId) => get<ModelConnection>(`/waggle/v1/model-connections/${encode(connectionId)}`),
      saveConnection: (connectionRequest) => post<ModelConnection>("/waggle/v1/model-connections", connectionRequest),
      setConnectionStatus: (connectionId, status) => patch<ModelConnection>(`/waggle/v1/model-connections/${encode(connectionId)}`, { status }),
    },
    projects: {
      list: (listOptions) => get<ListProjectsResponse>(`/waggle/v1/projects${projectListQuery(listOptions)}`),
      create: (projectRequest) => post<ProjectResponse>("/waggle/v1/projects", projectRequest),
      upsert: (projectRequest) => post<ProjectResponse & { status?: "created" | "updated" }>("/waggle/v1/projects:upsert", projectRequest),
      get: (projectId) => get<ProjectResponse>(`/waggle/v1/projects/${encode(projectId)}`),
      patch: (projectId, projectPatch) => patch<ProjectResponse>(`/waggle/v1/projects/${encode(projectId)}`, projectPatch),
      archive: (projectId) => post<ProjectResponse>(`/waggle/v1/projects/${encode(projectId)}/archive`),
      doctor: (projectId) => get<JsonObject>(`/waggle/v1/projects/${encode(projectId)}/doctor`),
      capabilities: (projectId) => get<ProjectCapabilityBindingsResponse>(`/waggle/v1/projects/${encode(projectId)}/capabilities`),
      bindCapability: (projectId, capabilityRequest) => post<ProjectCapabilityBindingResponse>(`/waggle/v1/projects/${encode(projectId)}/capabilities`, capabilityRequest),
      patchCapability: (projectId, bindingId, capabilityPatch) => patch<ProjectCapabilityBindingResponse>(`/waggle/v1/projects/${encode(projectId)}/capabilities/${encode(bindingId)}`, capabilityPatch),
      disableCapability: (projectId, bindingId) => post<ProjectCapabilityBindingResponse>(`/waggle/v1/projects/${encode(projectId)}/capabilities/${encode(bindingId)}/disable`),
      filesystem: (projectId) => get<ProjectFilesystemResponse>(`/waggle/v1/projects/${encode(projectId)}/filesystem`),
      files: (projectId, options) => get<ProjectFilesResponse>(`/waggle/v1/projects/${encode(projectId)}/files${projectFilesQuery(options)}`),
      fileContent: (projectId, options) => get<ProjectFileContentResponse>(`/waggle/v1/projects/${encode(projectId)}/files/content${projectFileContentQuery(options)}`),
      bindFilesystem: (projectId, filesystemRequest) => post<ProjectFilesystemVerificationResponse>(`/waggle/v1/projects/${encode(projectId)}/filesystem/bind`, filesystemRequest),
      verifyFilesystem: (projectId, filesystemRequest) => post<ProjectFilesystemVerificationResponse>(`/waggle/v1/projects/${encode(projectId)}/filesystem/verify`, filesystemRequest ?? {}),
      agentPackages: (projectId) => get<JsonObject>(`/waggle/v1/projects/${encode(projectId)}/agent-packages`),
      bindAgentPackage: (projectId, bindingRequest) => post<ProjectAgentPackageBindingResponse>(`/waggle/v1/projects/${encode(projectId)}/agent-packages`, bindingRequest),
      artifacts: (projectId, artifactOptions) => get<ProjectArtifactsResponse>(`/waggle/v1/projects/${encode(projectId)}/artifacts${projectArtifactsQuery(artifactOptions)}`),
      artifactPages: (projectId, artifactOptions) => listProjectArtifactPages(get, projectId, artifactOptions),
      artifactContent: (projectId, artifactId, artifactOptions) => get<ProjectArtifactContentResponse>(`/waggle/v1/projects/${encode(projectId)}/artifacts/${encode(artifactId)}/content${projectArtifactContentQuery(artifactOptions)}`),
      createSession: (projectId, sessionRequest) => post<JsonObject>(`/waggle/v1/projects/${encode(projectId)}/sessions`, sessionRequest),
      listSessions: (projectId, options) => get<ProjectSessionsResponse>(`/waggle/v1/projects/${encode(projectId)}/sessions${projectSessionsQuery(options)}`),
      getSession: (projectId, sessionId) => get<JsonObject>(`/waggle/v1/projects/${encode(projectId)}/sessions/${encode(sessionId)}`),
      archiveSession: (projectId, sessionId, body) => post<JsonObject>(`/waggle/v1/projects/${encode(projectId)}/sessions/${encode(sessionId)}/archive`, body),
      closeSession: (projectId, sessionId, body) => post<JsonObject>(`/waggle/v1/projects/${encode(projectId)}/sessions/${encode(sessionId)}/close`, body),
      createRun: (projectId, runRequest) => post<ProjectRunResponse>(`/waggle/v1/projects/${encode(projectId)}/runs`, runRequest),
    },
    agentPackages: {
      create: (packageManifest) => post<JsonObject>("/waggle/v1/packages", packageManifest),
      get: (packageId) => get<JsonObject>(`/waggle/v1/packages/${encode(packageId)}`),
      list: () => get<JsonObject>("/waggle/v1/packages"),
      listVersions: (packageId) => get<{ readonly versions: readonly AgentPackageVersion[] }>(`/waggle/v1/packages/${encode(packageId)}/versions`),
      getVersion: (packageId, version) => get<AgentPackageVersion>(`/waggle/v1/packages/${encode(packageId)}/versions/${encode(version)}`),
      createVersion: (packageId, source) => post<JsonObject>(`/waggle/v1/packages/${encode(packageId)}/versions`, source),
      validateVersion: (packageId, version) => post<JsonObject>(`/waggle/v1/packages/${encode(packageId)}/versions/${encode(version)}/validate`),
      runEval: (packageId, version, body) => post<JsonObject>(`/waggle/v1/packages/${encode(packageId)}/versions/${encode(version)}/eval`, body),
      release: (packageId, version, body) => post<JsonObject>(`/waggle/v1/packages/${encode(packageId)}/versions/${encode(version)}/release`, body),
      rollback: (packageId, version, body) => post<JsonObject>(`/waggle/v1/packages/${encode(packageId)}/versions/${encode(version)}/rollback`, body),
      deprecate: (packageId, version, body) => post<JsonObject>(`/waggle/v1/packages/${encode(packageId)}/versions/${encode(version)}/deprecate`, body),
    },
    tools: {
      list: () => get<JsonObject>("/waggle/v1/tools"),
      get: (toolName) => get<ToolDefinition>(`/waggle/v1/tools/${encode(toolName)}`),
      validate: (tool) => post<JsonObject>("/waggle/v1/tools/validate", tool),
      explainPermission: (permissionRequest) => post<JsonObject>("/waggle/v1/tools/explain-permission", permissionRequest),
    },
    sessions: {
      create: (sessionRequest) => post<AgentSessionResponse>("/waggle/v1/sessions", sessionRequest),
      get: (sessionId) => get<JsonObject>(`/waggle/v1/sessions/${encode(sessionId)}`),
      update: (sessionId, sessionPatch) => patch<JsonObject>(`/waggle/v1/sessions/${encode(sessionId)}`, sessionPatch),
      messages: (sessionId) => get<JsonObject>(`/waggle/v1/sessions/${encode(sessionId)}/messages`),
      summary: (sessionId) => get<JsonObject>(`/waggle/v1/sessions/${encode(sessionId)}/summary`),
      environment: (sessionId) => get<JsonObject>(`/waggle/v1/sessions/${encode(sessionId)}/environment`),
      runs: (sessionId) => get<JsonObject>(`/waggle/v1/sessions/${encode(sessionId)}/runs`),
      sessionWorld: (sessionId) => get<JsonObject>(`/waggle/v1/sessions/${encode(sessionId)}/session-world`),
      createProviderProfile: (sessionId, profileRequest) => post<SessionProviderProfile>(`/waggle/v1/sessions/${encode(sessionId)}/provider-profile`, profileRequest),
      getProviderProfile: (sessionId) => get<SessionProviderProfile>(`/waggle/v1/sessions/${encode(sessionId)}/provider-profile`),
      compact: (sessionId, body) => post<JsonObject>(`/waggle/v1/sessions/${encode(sessionId)}/compact`, body),
      archive: (sessionId, body) => post<JsonObject>(`/waggle/v1/sessions/${encode(sessionId)}/archive`, body),
      close: (sessionId, body) => post<JsonObject>(`/waggle/v1/sessions/${encode(sessionId)}/close`, body),
    },
    runs: {
      create: (runRequest) => post<ProjectRunResponse>("/waggle/v1/runs", runRequest),
      createForSession: (runRequest) => post<AgentRunResponse>(`/waggle/v1/sessions/${encode(runRequest.sessionId)}/runs`, runRequest),
      get: (runId) => get<JsonObject>(`/waggle/v1/runs/${encode(runId)}`),
      cancel: (runId, body) => post<JsonObject>(`/waggle/v1/runs/${encode(runId)}/cancel`, body),
      execute: (runId, body) => post<JsonObject>(`/waggle/v1/runs/${encode(runId)}/execute`, body),
      events: (runId, eventOptions) => listRunEvents(get, runId, eventOptions),
      eventStreamPath: (runId, afterSequenceOrOptions) => `/waggle/v1/runs/${encode(runId)}/events:stream${runEventsQuery(typeof afterSequenceOrOptions === "number" ? { fromSequence: afterSequenceOrOptions } : afterSequenceOrOptions)}`,
      trace: (runId) => get<JsonObject>(`/waggle/v1/runs/${encode(runId)}/trace`),
      audit: (runId) => get<JsonObject>(`/waggle/v1/runs/${encode(runId)}/audit`),
      evidence: (runId) => get<JsonObject>(`/waggle/v1/runs/${encode(runId)}/evidence`),
      governedEvidence: (runId, evidenceOptions) => get<GovernedRunEvidenceResponse>(`/waggle/v1/runs/${encode(runId)}/governed-evidence${governedEvidenceQuery(evidenceOptions)}`),
      governedEvidencePages: (runId, evidenceOptions) => listGovernedEvidencePages(get, runId, evidenceOptions),
      toolCalls: (runId) => get<JsonObject>(`/waggle/v1/runs/${encode(runId)}/tool-calls`),
      toolCall: (runId, toolCallId) => get<ToolCallPublicView>(`/waggle/v1/runs/${encode(runId)}/tool-calls/${encode(toolCallId)}`),
      toolCallOutput: (runId, toolCallId) => get<JsonObject>(`/waggle/v1/runs/${encode(runId)}/tool-calls/${encode(toolCallId)}/output?view=preview`),
      rawToolOutput: (runId, toolCallId) => get<JsonObject>(`/waggle/v1/dev/runs/${encode(runId)}/tool-calls/${encode(toolCallId)}/raw-output`),
      diff: (runId, diffId) => get<RunDiffResponse>(`/waggle/v1/runs/${encode(runId)}/diffs/${encode(diffId)}`),
      diffFile: (runId, diffId, path) => get<RunDiffFileResponse>(`/waggle/v1/runs/${encode(runId)}/diffs/${encode(diffId)}/files/${encode(path)}`),
      permissionDecisions: (runId) => get<JsonObject>(`/waggle/v1/runs/${encode(runId)}/permission-decisions`),
      permissions: (runId) => get<RunPermissionsResponse>(`/waggle/v1/runs/${encode(runId)}/permissions`),
      explainPermission: (runId, permissionRequest) => post<JsonObject>(`/waggle/v1/runs/${encode(runId)}/permissions/explain`, permissionRequest),
      runPermissionBoundary: (runId) => get<RunPermissionBoundaryView>(`/waggle/v1/runs/${encode(runId)}/run-permission-boundary`),
      providerSurface: (runId) => get<RunProviderSurfaceResponse>(`/waggle/v1/runs/${encode(runId)}/provider-surface`),
      providerSurfaceExplain: (runId) => get<RunProviderSurfaceExplainResponse>(`/waggle/v1/runs/${encode(runId)}/provider-surface/explain`),
      runModelSurface: (runId) => get<RunModelSurfaceResponse>(`/waggle/v1/runs/${encode(runId)}/run-model-surface`),
      runModelSurfaceExplain: (runId) => get<RunModelSurfaceExplainResponse>(`/waggle/v1/runs/${encode(runId)}/run-model-surface/explain`),
      confirm: (runId, body) => post<JsonObject>(`/waggle/v1/runs/${encode(runId)}/confirm`, body),
      confirmations: (runId) => get<RunConfirmationsResponse>(`/waggle/v1/runs/${encode(runId)}/confirmations`),
      confirmLegacy: (runId, body) => post<JsonObject>(`/waggle/v1/runs/${encode(runId)}/confirmations`, body),
      decideConfirmation: (runId, confirmationId, body) => post<JsonObject>(`/waggle/v1/runs/${encode(runId)}/confirmations/${encode(confirmationId)}/decide`, body),
    },
    confirmations: {
      get: (confirmationId) => get<JsonObject>(`/waggle/v1/confirmations/${encode(confirmationId)}`),
      decide: (confirmationId, body) => post<JsonObject>(`/waggle/v1/confirmations/${encode(confirmationId)}/decide`, body),
    },
    explain: {
      permission: (permissionRequest) => post<JsonObject>("/waggle/v1/explain/permission", permissionRequest),
      runPermissionBoundary: (explainRequest) => post<JsonObject>("/waggle/v1/explain/run-permission-boundary", explainRequest),
      sandbox: (explainRequest) => post<JsonObject>("/waggle/v1/explain/sandbox", explainRequest),
      scheduler: (explainRequest) => post<JsonObject>("/waggle/v1/explain/scheduler", explainRequest),
      sessionWorld: (explainRequest) => post<JsonObject>("/waggle/v1/explain/session-world", explainRequest),
      toolCall: (explainRequest) => post<JsonObject>("/waggle/v1/explain/tool-call", explainRequest),
    },
  };
}

async function* listRunEvents(get: <TResponse>(path: string) => Promise<TResponse>, runId: string, options: RunEventsOptions = {}): AsyncIterable<ParsedRunEvent> {
  const afterSequence = runEventsAfterSequence(options);
  const response = await get<RunEventsResponse>(`/waggle/v1/runs/${encode(runId)}/events${runEventsQuery(options)}`);
  if (!isRecord(response) || !Array.isArray(response.events)) {
    throw new WaggleValidationError("Waggle run events response must include an events array.", { status: 0, responseBody: response });
  }

  const knownEvents: RunEvent[] = [];
  const unknownEvents: ParsedRunEvent[] = [];
  for (const rawEvent of response.events) {
    const parsed = parseRunEvent(rawEvent);
    if ("raw" in parsed && parsed.type === "unknown") {
      if (options.includeUnknown !== false) unknownEvents.push(parsed);
      continue;
    }
    if (parsed.sequence > afterSequence) knownEvents.push(parsed);
  }

  const seenIds = new Set<string>();
  const seenSequences = new Set<number>();
  for (const event of knownEvents.sort((left, right) => left.sequence - right.sequence)) {
    if (seenIds.has(event.id) || seenSequences.has(event.sequence)) continue;
    seenIds.add(event.id);
    seenSequences.add(event.sequence);
    yield event;
  }
  for (const event of unknownEvents) yield event;
}

function runEventsAfterSequence(options: RunEventsOptions): number {
  return Math.max(options.afterSequence ?? 0, options.fromSequence ?? 0);
}

function runEventsQuery(options: RunEventStreamPathOptions | undefined): string {
  if (options === undefined) return "";
  const params = new URLSearchParams();
  const fromSequence = runEventsAfterSequence(options);
  if (fromSequence > 0) params.set("fromSequence", String(fromSequence));
  if (options.limit !== undefined && options.limit > 0) params.set("limit", String(options.limit));
  if (options.visibility !== undefined) params.set("visibility", options.visibility);
  if (options.includeDeveloperEvents === true) params.set("includeDeveloperEvents", "true");
  if (options.eventName !== undefined) params.set("eventName", options.eventName);
  const query = params.toString();
  return query.length === 0 ? "" : `?${query}`;
}

async function* listAttentionPages(
  get: <TResponse>(path: string) => Promise<TResponse>,
  options: TaskAttentionFeedOptions = {}
): AsyncIterable<TaskAttentionFeedResponse> {
  let afterCursor = options.afterCursor;
  const seenCursors = new Set<string>();
  while (true) {
    const response = await get<TaskAttentionFeedResponse>(`/waggle/v1/attention${attentionFeedQuery({ ...options, ...(afterCursor === undefined ? {} : { afterCursor }) })}`);
    if (!isRecord(response) || !Array.isArray(response.items) || typeof response.hasMore !== "boolean" || !isRecord(response.retention)) {
      throw new WaggleValidationError("Waggle attention feed response is invalid.", { status: 0, responseBody: response });
    }
    yield response;
    if (!response.hasMore) return;
    if (typeof response.nextCursor !== "string" || response.nextCursor.length === 0 || response.nextCursor === afterCursor || seenCursors.has(response.nextCursor)) {
      throw new WaggleValidationError("Waggle attention feed pagination did not advance its cursor.", { status: 0, responseBody: response });
    }
    seenCursors.add(response.nextCursor);
    afterCursor = response.nextCursor;
  }
}

async function* listActiveTaskPages(
  get: <TResponse>(path: string) => Promise<TResponse>,
  options: ActiveTaskSnapshotOptions = {}
): AsyncIterable<ActiveTaskSnapshotResponse> {
  let cursor = options.cursor;
  const seenCursors = new Set<string>();
  while (true) {
    const response = await get<ActiveTaskSnapshotResponse>(`/waggle/v1/active-tasks${activeTaskSnapshotQuery({ ...options, ...(cursor === undefined ? {} : { cursor }) })}`);
    if (!isRecord(response) || !Array.isArray(response.items) || typeof response.snapshotAt !== "string" || typeof response.hasMore !== "boolean") {
      throw new WaggleValidationError("Waggle active task snapshot response is invalid.", { status: 0, responseBody: response });
    }
    yield response;
    if (!response.hasMore) return;
    if (typeof response.nextCursor !== "string" || response.nextCursor.length === 0 || response.nextCursor === cursor || seenCursors.has(response.nextCursor)) {
      throw new WaggleValidationError("Waggle active task snapshot pagination did not advance its cursor.", { status: 0, responseBody: response });
    }
    seenCursors.add(response.nextCursor);
    cursor = response.nextCursor;
  }
}

function activeTaskSnapshotQuery(options: ActiveTaskSnapshotOptions | undefined): string {
  if (options === undefined) return "";
  const params = new URLSearchParams();
  if (options.cursor !== undefined) params.set("cursor", options.cursor);
  if (options.limit !== undefined) params.set("limit", String(options.limit));
  if (options.actorRef !== undefined) params.set("actorRef", options.actorRef);
  const query = params.toString();
  return query.length === 0 ? "" : `?${query}`;
}

function attentionFeedQuery(options: TaskAttentionFeedOptions | undefined): string {
  if (options === undefined) return "";
  const params = new URLSearchParams();
  if (options.afterCursor !== undefined) params.set("afterCursor", options.afterCursor);
  if (options.limit !== undefined) params.set("limit", String(options.limit));
  if (options.actorRef !== undefined) params.set("actorRef", options.actorRef);
  const query = params.toString();
  return query.length === 0 ? "" : `?${query}`;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function encode(value: string): string {
  return encodeURIComponent(value);
}

function projectListQuery(options: ListProjectsRequest | undefined): string {
  void options;
  return "";
}

function projectSessionsQuery(options: ListProjectSessionsOptions | undefined): string {
  return options?.includeArchived === true ? "?includeArchived=true" : "";
}

function projectFilesQuery(options: ProjectFilesOptions): string {
  const query = new URLSearchParams({ actorRef: options.actorRef });
  if (options.path !== undefined) query.set("path", options.path);
  if (options.depth !== undefined) query.set("depth", String(options.depth));
  if (options.limit !== undefined) query.set("limit", String(options.limit));
  if (options.cursor !== undefined) query.set("cursor", options.cursor);
  return `?${query.toString()}`;
}

function projectFileContentQuery(options: ProjectFileContentOptions): string {
  const query = new URLSearchParams({ actorRef: options.actorRef, path: options.path });
  if (options.startLine !== undefined) query.set("startLine", String(options.startLine));
  if (options.endLine !== undefined) query.set("endLine", String(options.endLine));
  if (options.maxBytes !== undefined) query.set("maxBytes", String(options.maxBytes));
  return `?${query.toString()}`;
}

function projectArtifactsQuery(options: ProjectArtifactsOptions | undefined): string {
  if (options === undefined) return "";
  const query = new URLSearchParams();
  if (options.actorRef !== undefined) query.set("actorRef", options.actorRef);
  if (options.limit !== undefined) query.set("limit", String(options.limit));
  if (options.cursor !== undefined) query.set("cursor", options.cursor);
  const value = query.toString();
  return value.length === 0 ? "" : `?${value}`;
}

function governedEvidenceQuery(options: GovernedEvidenceOptions | undefined): string {
  if (options === undefined) return "";
  const query = new URLSearchParams();
  if (options.actorRef !== undefined) query.set("actorRef", options.actorRef);
  if (options.limit !== undefined) query.set("limit", String(options.limit));
  if (options.cursor !== undefined) query.set("cursor", options.cursor);
  const value = query.toString();
  return value.length === 0 ? "" : `?${value}`;
}

async function* listGovernedEvidencePages(get: <T>(path: string) => Promise<T>, runId: string, options: GovernedEvidenceOptions | undefined): AsyncIterable<GovernedRunEvidenceResponse> {
  let cursor = options?.cursor;
  const seenCursors = new Set<string>();
  while (true) {
    const response = await get<GovernedRunEvidenceResponse>(`/waggle/v1/runs/${encode(runId)}/governed-evidence${governedEvidenceQuery({ ...options, ...(cursor === undefined ? {} : { cursor }) })}`);
    if (!isRecord(response) || !Array.isArray(response.details) || typeof response.truncated !== "boolean") {
      throw new WaggleValidationError("Waggle governed evidence response is invalid.", { status: 0, responseBody: response });
    }
    yield response;
    if (!response.truncated) return;
    if (typeof response.nextCursor !== "string" || response.nextCursor.length === 0 || response.nextCursor === cursor || seenCursors.has(response.nextCursor)) {
      throw new WaggleValidationError("Waggle governed evidence pagination did not advance its cursor.", { status: 0, responseBody: response });
    }
    seenCursors.add(response.nextCursor);
    cursor = response.nextCursor;
  }
}

function projectArtifactContentQuery(options: ProjectArtifactContentOptions): string {
  const query = new URLSearchParams({ actorRef: options.actorRef });
  if (options.purpose !== undefined) query.set("purpose", options.purpose);
  if (options.offset !== undefined) query.set("offset", String(options.offset));
  if (options.maxBytes !== undefined) query.set("maxBytes", String(options.maxBytes));
  return `?${query.toString()}`;
}

async function* listProjectArtifactPages(
  get: <TResponse>(path: string) => Promise<TResponse>,
  projectId: string,
  options: ProjectArtifactsOptions = {}
): AsyncIterable<ProjectArtifactsResponse> {
  let cursor = options.cursor;
  const seenCursors = new Set<string>();
  while (true) {
    const response = await get<ProjectArtifactsResponse>(`/waggle/v1/projects/${encode(projectId)}/artifacts${projectArtifactsQuery({ ...options, ...(cursor === undefined ? {} : { cursor }) })}`);
    if (!isRecord(response) || !Array.isArray(response.artifacts) || typeof response.truncated !== "boolean") {
      throw new WaggleValidationError("Waggle artifact list response is invalid.", { status: 0, responseBody: response });
    }
    yield response;
    if (!response.truncated) return;
    if (typeof response.nextCursor !== "string" || response.nextCursor.length === 0 || response.nextCursor === cursor || seenCursors.has(response.nextCursor)) {
      throw new WaggleValidationError("Waggle artifact pagination did not advance its cursor.", { status: 0, responseBody: response });
    }
    seenCursors.add(response.nextCursor);
    cursor = response.nextCursor;
  }
}

function providerAvailabilityQuery(options: { readonly scopeType?: string; readonly scopeRef?: string } | undefined): string {
  if (options?.scopeType === undefined || options.scopeRef === undefined) return "";
  return `?scopeType=${encode(options.scopeType)}&scopeRef=${encode(options.scopeRef)}`;
}

function evaluateCompatibility(server: WaggleCompatibilityResponse, options: WaggleCompatibilityCheckOptions = {}): WaggleCompatibilityCheckResult {
  const issues: string[] = [];
  const warnings: string[] = [];

  if (server.status === "incompatible") issues.push("server reported incompatible status");
  if (!includesString(sdkCompatibility.supportedApiVersions, server.apiVersion)) issues.push(`unsupported API version: ${server.apiVersion}`);
  if (!includesString(sdkCompatibility.supportedProtocolVersions, server.protocolVersion)) issues.push(`unsupported protocol version: ${server.protocolVersion}`);
  if (server.supportedSdkRanges !== undefined && !server.supportedSdkRanges.some((range) => versionSatisfiesRange(sdkCompatibility.sdkVersion, range))) {
    issues.push(`SDK version ${sdkCompatibility.sdkVersion} is outside server supported ranges: ${server.supportedSdkRanges.join(", ")}`);
  }
  if (server.protocolSha === undefined) {
    warnings.push("server did not expose protocolSha");
  } else if (options.strictProtocolSha !== false && server.protocolSha !== sdkCompatibility.generatedFromProtocolSha) {
    issues.push(`protocol SHA mismatch: server=${server.protocolSha} sdk=${sdkCompatibility.generatedFromProtocolSha}`);
  }

  return { compatible: issues.length === 0, server, sdk: sdkCompatibility, issues, warnings };
}

function versionSatisfiesRange(version: string, range: string): boolean {
  if (range === version) return true;
  if (range.endsWith(".x")) return version.startsWith(`${range.slice(0, -1)}`);
  if (range.startsWith("^")) return versionSatisfiesCaretRange(version, range.slice(1));
  return false;
}

function includesString(values: readonly string[], value: string): boolean {
  return values.includes(value);
}

function versionSatisfiesCaretRange(version: string, lowerBound: string): boolean {
  const parsedVersion = parseSemver(version);
  const parsedLowerBound = parseSemver(lowerBound);
  if (parsedVersion === undefined || parsedLowerBound === undefined) return false;
  if (compareSemver(parsedVersion, parsedLowerBound) < 0) return false;
  const upperBound = parsedLowerBound.major === 0
    ? { major: 0, minor: parsedLowerBound.minor + 1, patch: 0 }
    : { major: parsedLowerBound.major + 1, minor: 0, patch: 0 };
  return compareSemver(parsedVersion, upperBound) < 0;
}

interface ParsedSemver {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
}

function parseSemver(value: string): ParsedSemver | undefined {
  const match = /^(\d+)\.(\d+)\.(\d+)$/.exec(value);
  if (match === null) return undefined;
  const [, major, minor, patch] = match;
  if (major === undefined || minor === undefined || patch === undefined) return undefined;
  return { major: Number(major), minor: Number(minor), patch: Number(patch) };
}

function compareSemver(left: ParsedSemver, right: ParsedSemver): number {
  if (left.major !== right.major) return left.major - right.major;
  if (left.minor !== right.minor) return left.minor - right.minor;
  return left.patch - right.patch;
}

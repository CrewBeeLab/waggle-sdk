import type { CreateProviderAvailabilityRequest, CreateProviderInstallationRequest, CreateSessionProviderProfileRequest, ProviderBundle } from "../contracts/index.js";
import type { WaggleClient } from "../client/index.js";

export async function registerProviderBundle(client: WaggleClient, bundle: ProviderBundle) { return client.providers.bundles.create(bundle); }
export async function installProvider(client: WaggleClient, request: CreateProviderInstallationRequest) { return client.providers.installations.create(request); }
export async function verifyProviderInstallation(client: WaggleClient, installationId: string) { return client.providers.installations.verify(installationId); }
export async function createProviderAvailability(client: WaggleClient, request: CreateProviderAvailabilityRequest) { return client.providers.availability.create(request); }
export async function createSessionProviderProfile(client: WaggleClient, sessionId: string, request: CreateSessionProviderProfileRequest) { return client.sessions.createProviderProfile(sessionId, request); }
export async function getSessionProviderProfile(client: WaggleClient, sessionId: string) { return client.sessions.getProviderProfile(sessionId); }

import { createWaggleClient, type WaggleClient, type WaggleClientOptions } from "../client/index.js";

export function createMockWaggleClient(responses: Record<string, unknown> = {}): WaggleClient {
  const fetchImpl: WaggleClientOptions["fetch"] = async (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.toString() : input.url;
    const method = init?.method ?? "GET";
    const key = `${method} ${new URL(url).pathname}`;
    const body = JSON.stringify(responses[key] ?? {});
    return new Response(body, { status: 200, headers: { "content-type": "application/json" } });
  };
  return createWaggleClient({ baseUrl: "https://waggle.test", fetch: fetchImpl, auth: { type: "none" } });
}

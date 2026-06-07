import type { ToolProviderRequest, ToolProviderRequestVerifier } from "./index.js";

export function serviceTokenVerifier(serviceToken: string): ToolProviderRequestVerifier {
  return {
    verify(request: ToolProviderRequest): boolean {
      return request.headers.get("authorization") === `Bearer ${serviceToken}`;
    },
  };
}

export function hmacVerifier(secret: string, signatureHeader?: string): ToolProviderRequestVerifier;
export function hmacVerifier(options: { readonly secret: string; readonly signatureHeader?: string; readonly clockSkewMs?: number }): ToolProviderRequestVerifier;
export function hmacVerifier(secretOrOptions: string | { readonly secret: string; readonly signatureHeader?: string; readonly clockSkewMs?: number }, signatureHeader = "x-waggle-signature"): ToolProviderRequestVerifier {
  const secret = typeof secretOrOptions === "string" ? secretOrOptions : secretOrOptions.secret;
  const headerName = typeof secretOrOptions === "string" ? signatureHeader : secretOrOptions.signatureHeader ?? signatureHeader;
  return {
    async verify(request: ToolProviderRequest): Promise<boolean> {
      const signature = request.headers.get(headerName);
      if (!signature || request.body === undefined) return false;
      return verifyHmacSignature(secret, request.body, signature);
    },
  };
}

async function verifyHmacSignature(secret: string, body: string, expectedSignature: string): Promise<boolean> {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) return false;
  try {
    const encoder = new TextEncoder();
    const key = await cryptoApi.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const digest = await cryptoApi.subtle.sign("HMAC", key, encoder.encode(body));
    const hex = bytesToHex(new Uint8Array(digest));
    return timingSafeEqual(hex, normalizeSignature(expectedSignature));
  } catch (error) {
    return error instanceof Error ? false : false;
  }
}

function normalizeSignature(signature: string): string {
  return signature.startsWith("sha256=") ? signature.slice("sha256=".length) : signature;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    const leftCode = left.charCodeAt(index);
    const rightCode = right.charCodeAt(index);
    diff |= leftCode ^ rightCode;
  }
  return diff === 0;
}

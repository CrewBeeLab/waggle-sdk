export interface WebhookVerificationResult {
  ok: boolean;
  reason?: string;
  deliveryId?: string;
  eventId?: string;
  eventType?: string;
}

export interface VerifyWebhookRequestOptions {
  readonly serviceToken?: string;
  readonly hmacSecret?: string;
  readonly body?: string;
  readonly now?: Date;
  readonly toleranceSeconds?: number;
  readonly signatureHeader?: string;
  readonly timestampHeader?: string;
}

const webhookHeaderNames = {
  deliveryId: "x-waggle-delivery-id",
  eventId: "x-waggle-event-id",
  eventType: "x-waggle-event-type",
  timestamp: "x-waggle-timestamp",
  signature: "x-waggle-signature"
} as const;

const webhookSignaturePrefix = "sha256=";

export async function verifyWebhookRequest(headers: Headers, options: VerifyWebhookRequestOptions = {}): Promise<WebhookVerificationResult> {
  if (options.serviceToken !== undefined && headers.get("authorization") !== `Bearer ${options.serviceToken}`) {
    return { ok: false, reason: "invalid_service_token" };
  }
  if (options.hmacSecret !== undefined) {
    const body = options.body;
    if (body === undefined) return { ok: false, reason: "webhook_body_required" };
    const timestampHeader = options.timestampHeader ?? webhookHeaderNames.timestamp;
    const signatureHeader = options.signatureHeader ?? webhookHeaderNames.signature;
    const timestamp = headers.get(timestampHeader);
    const signature = headers.get(signatureHeader);
    if (timestamp === null || signature === null) return { ok: false, reason: "missing_webhook_signature_headers" };
    if (!isWebhookTimestampWithinTolerance(timestamp, options.now ?? new Date(), options.toleranceSeconds ?? 300)) {
      return { ok: false, reason: "webhook_timestamp_out_of_tolerance" };
    }
    if (!await verifyWebhookHmacSignature(options.hmacSecret, `${timestamp}.${body}`, signature)) {
      return { ok: false, reason: "invalid_webhook_signature" };
    }
  }
  const deliveryId = headers.get(webhookHeaderNames.deliveryId) ?? undefined;
  const eventId = headers.get(webhookHeaderNames.eventId) ?? undefined;
  const eventType = headers.get(webhookHeaderNames.eventType) ?? undefined;
  return {
    ok: true,
    ...(deliveryId === undefined ? {} : { deliveryId }),
    ...(eventId === undefined ? {} : { eventId }),
    ...(eventType === undefined ? {} : { eventType })
  };
}

async function verifyWebhookHmacSignature(secret: string, signedPayload: string, expectedSignature: string): Promise<boolean> {
  const cryptoApi = globalThis.crypto;
  if (!cryptoApi?.subtle) return false;
  try {
    const encoder = new TextEncoder();
    const key = await cryptoApi.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const digest = await cryptoApi.subtle.sign("HMAC", key, encoder.encode(signedPayload));
    const hex = bytesToHex(new Uint8Array(digest));
    return timingSafeEqual(hex, normalizeSignature(expectedSignature));
  } catch {
    return false;
  }
}

function isWebhookTimestampWithinTolerance(timestamp: string, now: Date, toleranceSeconds: number): boolean {
  const parsed = Date.parse(timestamp);
  if (!Number.isFinite(parsed)) return false;
  return Math.abs(now.getTime() - parsed) <= toleranceSeconds * 1_000;
}

function normalizeSignature(signature: string): string {
  return signature.startsWith(webhookSignaturePrefix) ? signature.slice(webhookSignaturePrefix.length) : signature;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join("");
}

function timingSafeEqual(left: string, right: string): boolean {
  if (left.length !== right.length) return false;
  let diff = 0;
  for (let index = 0; index < left.length; index += 1) {
    diff |= left.charCodeAt(index) ^ right.charCodeAt(index);
  }
  return diff === 0;
}

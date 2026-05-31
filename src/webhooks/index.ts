export interface WebhookVerificationResult {
  ok: boolean;
  reason?: string;
}

export function verifyWebhookRequest(headers: Headers, options: { serviceToken?: string } = {}): WebhookVerificationResult {
  if (options.serviceToken && headers.get("authorization") !== `Bearer ${options.serviceToken}`) {
    return { ok: false, reason: "invalid_service_token" };
  }
  return { ok: true };
}

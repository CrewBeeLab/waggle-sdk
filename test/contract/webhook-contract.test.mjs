import test from "node:test";
import assert from "node:assert/strict";
import { createHmac } from "node:crypto";

import { verifyWebhookRequest } from "../../dist/webhooks/index.js";

test("webhook verifier validates Waggle callback HMAC signatures and replay window", async () => {
  const body = JSON.stringify({ kind: "waggle.callback", deliveryId: "callback_1", eventType: "run.succeeded", event: { runId: "run_1" } });
  const timestamp = "2026-06-05T00:00:00.000Z";
  const signature = `sha256=${createHmac("sha256", "callback-secret").update(`${timestamp}.${body}`).digest("hex")}`;
  const headers = new Headers({
    "x-waggle-delivery-id": "callback_1",
    "x-waggle-event-id": "outbox_1",
    "x-waggle-event-type": "run.succeeded",
    "x-waggle-timestamp": timestamp,
    "x-waggle-signature": signature
  });

  assert.deepEqual(await verifyWebhookRequest(headers, { hmacSecret: "callback-secret", body, now: new Date(timestamp) }), {
    ok: true,
    deliveryId: "callback_1",
    eventId: "outbox_1",
    eventType: "run.succeeded"
  });
  assert.deepEqual(await verifyWebhookRequest(headers, { hmacSecret: "callback-secret", body: JSON.stringify({ tampered: true }), now: new Date(timestamp) }), { ok: false, reason: "invalid_webhook_signature" });
  assert.deepEqual(await verifyWebhookRequest(headers, { hmacSecret: "callback-secret", body, now: new Date("2026-06-05T00:10:01.000Z"), toleranceSeconds: 300 }), { ok: false, reason: "webhook_timestamp_out_of_tolerance" });
});

test("webhook verifier preserves service token compatibility", async () => {
  assert.deepEqual(await verifyWebhookRequest(new Headers({ authorization: "Bearer secret" }), { serviceToken: "secret" }), { ok: true });
  assert.deepEqual(await verifyWebhookRequest(new Headers({ authorization: "Bearer wrong" }), { serviceToken: "secret" }), { ok: false, reason: "invalid_service_token" });
});

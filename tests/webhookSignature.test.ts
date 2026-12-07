import test from "node:test";
import assert from "node:assert/strict";
import {
  createWebhookSignature,
  verifyWebhookSignatureNode,
} from "../convex/lib/webhookSignature.node.ts";
import { verifyWebhookSignature } from "../convex/lib/webhookAuth.ts";

test("HMAC signatures verify for an unchanged method, path and payload", () => {
  const timestamp = "1764882000";
  const body = JSON.stringify({ eventId: "evt_123", eventType: "borrow_request.created" });
  const signature = createWebhookSignature("test-secret", timestamp, "POST", "/webhook/lendloop-events", body);
  assert.equal(verifyWebhookSignatureNode("test-secret", timestamp, signature, "POST", "/webhook/lendloop-events", body, 1764882000), true);
});

test("tampered payloads, paths and incorrect secrets are rejected", () => {
  const timestamp = "1764882000";
  const body = JSON.stringify({ loanId: "loan_123" });
  const signature = createWebhookSignature("test-secret", timestamp, "POST", "/n8n/reminder", body);
  assert.equal(verifyWebhookSignatureNode("wrong-secret", timestamp, signature, "POST", "/n8n/reminder", body, 1764882000), false);
  assert.equal(verifyWebhookSignatureNode("test-secret", timestamp, signature, "POST", "/n8n/reminder", `${body} `, 1764882000), false);
  assert.equal(verifyWebhookSignatureNode("test-secret", timestamp, signature, "POST", "/n8n/overdue", body, 1764882000), false);
});

test("expired signatures are rejected", () => {
  const timestamp = "1764882000";
  const body = "{}";
  const signature = createWebhookSignature("test-secret", timestamp, "POST", "/n8n/overdue", body);
  assert.equal(verifyWebhookSignatureNode("test-secret", timestamp, signature, "POST", "/n8n/overdue", body, 1764882401), false);
});

test("WebCrypto HTTP verifier accepts the same signed body", async () => {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const body = JSON.stringify({ loanId: "loan_abc", idempotencyKey: "loan_abc:2026-12-04", sentAt: Date.now() });
  const signature = createWebhookSignature("shared-secret", timestamp, "POST", "/n8n/reminder", body);
  assert.equal(await verifyWebhookSignature("shared-secret", timestamp, signature, "POST", "/n8n/reminder", body), true);
  assert.equal(await verifyWebhookSignature("shared-secret", timestamp, signature, "POST", "/n8n/overdue", body), false);
});


test("WebCrypto verifier rejects tampered payloads and expired timestamps", async () => {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const body = JSON.stringify({ eventId: "evt_456", idempotencyKey: "evt_456" });
  const signature = createWebhookSignature("shared-secret", timestamp, "POST", "/n8n/overdue", body);
  assert.equal(await verifyWebhookSignature("shared-secret", timestamp, signature, "POST", "/n8n/overdue", `${body} `), false);
  assert.equal(await verifyWebhookSignature("shared-secret", timestamp, signature, "POST", "/n8n/reminder", body), false);
  assert.equal(await verifyWebhookSignature("shared-secret", String(Number(timestamp) - 301), signature, "POST", "/n8n/overdue", body), false);
});

import { createHmac, timingSafeEqual } from "node:crypto";

export function createWebhookSignature(
  secret: string,
  timestamp: string,
  method: string,
  path: string,
  rawBody: string
) {
  const canonical = `${timestamp}.${method.toUpperCase()}.${path}.${rawBody}`;
  return createHmac("sha256", secret).update(canonical).digest("hex");
}

export function verifyWebhookSignatureNode(
  secret: string,
  timestamp: string,
  signature: string,
  method: string,
  path: string,
  rawBody: string,
  nowSeconds = Math.floor(Date.now() / 1000)
) {
  if (!/^\d{10}$/.test(timestamp) || !/^[a-f0-9]{64}$/i.test(signature)) return false;
  if (Math.abs(nowSeconds - Number(timestamp)) > 300) return false;
  const expected = Buffer.from(
    createWebhookSignature(secret, timestamp, method, path, rawBody),
    "hex"
  );
  const received = Buffer.from(signature, "hex");
  return expected.length === received.length && timingSafeEqual(expected, received);
}


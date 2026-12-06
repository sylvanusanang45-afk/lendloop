export async function verifyWebhookSignature(
  secret: string,
  timestamp: string | null,
  signature: string | null,
  method: string,
  path: string,
  rawBody: string
) {
  if (!timestamp || !signature || !/^\d{10}$/.test(timestamp)) return false;

  const timestampNumber = Number(timestamp);
  if (Math.abs(Date.now() / 1000 - timestampNumber) > 300) return false;

  const canonical = `${timestamp}.${method.toUpperCase()}.${path}.${rawBody}`;
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );

  const signed = await crypto.subtle.sign(
    "HMAC",
    key,
    new TextEncoder().encode(canonical)
  );

  const expected = Array.from(new Uint8Array(signed))
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("");

  if (expected.length !== signature.length) return false;

  let mismatch = 0;
  for (let index = 0; index < expected.length; index += 1) {
    mismatch |= expected.charCodeAt(index) ^ signature.charCodeAt(index);
  }
  return mismatch === 0;
}

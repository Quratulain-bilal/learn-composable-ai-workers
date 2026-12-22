import { createHmac, timingSafeEqual } from "node:crypto";

/**
 * Signed web-event endpoint (step 19): HMAC-SHA256 over the raw body,
 * compared in constant time. Missing or wrong signature is refused.
 */

export function signPayload(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload, "utf8").digest("hex");
}

export function verifySignature(
  payload: string,
  signature: string | undefined | null,
  secret: string,
): boolean {
  if (!signature) return false;
  if (!secret) return false;
  const expected = Buffer.from(signPayload(payload, secret), "utf8");
  const provided = Buffer.from(signature, "utf8");
  if (expected.length !== provided.length) return false;
  return timingSafeEqual(expected, provided);
}

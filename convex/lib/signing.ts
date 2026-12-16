// HMAC signing for Convex <-> n8n calls (BR-38, patterns/api-conventions.md §4). Web Crypto only.
import { SIGNATURE_MAX_SKEW_SECONDS } from "./constants";

const enc = new TextEncoder();

async function hmacHex(secret: string, data: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(data));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Returns the two headers for a signed call. `timestamp` is Unix seconds (UTC). */
export async function signBody(secret: string, rawBody: string, timestamp: number) {
  const hex = await hmacHex(secret, `${timestamp}.${rawBody}`);
  return {
    "X-LendLoop-Timestamp": String(timestamp),
    "X-LendLoop-Signature": `sha256=${hex}`,
  };
}

function timingSafeEqual(a: string, b: string): boolean {
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  let diff = ab.length ^ bb.length;
  const len = Math.max(ab.length, bb.length);
  for (let i = 0; i < len; i++) diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  return diff === 0;
}

/** Checks a signed call. `nowMs` is the receiver's clock. */
export async function verifySignature(
  secret: string,
  rawBody: string,
  timestampHeader: string | null,
  signatureHeader: string | null,
  nowMs: number,
): Promise<boolean> {
  if (!timestampHeader || !signatureHeader) return false;
  if (!/^\d{1,12}$/.test(timestampHeader)) return false;
  const ts = Number(timestampHeader);
  if (Math.abs(nowMs / 1000 - ts) > SIGNATURE_MAX_SKEW_SECONDS) return false;
  const expected = `sha256=${await hmacHex(secret, `${ts}.${rawBody}`)}`;
  return timingSafeEqual(expected, signatureHeader);
}

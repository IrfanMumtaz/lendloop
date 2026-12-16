import { describe, expect, it } from "vitest";
import { signBody, verifySignature } from "../../convex/lib/signing";

const secret = "s3cret";
const body = JSON.stringify({ runId: "abc", part: "log" });

describe("signed calls (BR-38)", () => {
  it("UNIT-10 a body signed with the secret verifies", async () => {
    const now = Date.UTC(2026, 11, 12, 12);
    const h = await signBody(secret, body, now / 1000);
    expect(await verifySignature(secret, body, h["X-LendLoop-Timestamp"], h["X-LendLoop-Signature"], now)).toBe(true);
  });

  it("UNIT-11 a changed body, wrong secret, or stale timestamp is rejected", async () => {
    const now = Date.UTC(2026, 11, 12, 12);
    const h = await signBody(secret, body, now / 1000);
    const ts = h["X-LendLoop-Timestamp"];
    const sig = h["X-LendLoop-Signature"];
    expect(await verifySignature(secret, body + " ", ts, sig, now)).toBe(false);
    expect(await verifySignature("other", body, ts, sig, now)).toBe(false);
    expect(await verifySignature(secret, body, ts, sig, now + 301_000)).toBe(false);
    expect(await verifySignature(secret, body, null, sig, now)).toBe(false);
  });
});

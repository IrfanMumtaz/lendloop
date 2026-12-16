import { vi } from "vitest";

export const NOW = Date.UTC(2026, 11, 12, 10, 0); // 12 Dec 2026, 10:00 UTC
export const TODAY = "2026-12-12";

/** Fake clock at NOW; n8n answers 202 with an execution id unless a test replaces fetch. */
export function setupClock() {
  vi.useFakeTimers();
  vi.setSystemTime(NOW);
  const fetchMock = vi.fn(async () => new Response(JSON.stringify({ executionId: "exec-1" }), { status: 202 }));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

/** The data of the ConvexError a call threw (refusal or invalid). */
export async function errorOf(p: Promise<unknown>): Promise<Record<string, unknown>> {
  try {
    await p;
  } catch (e) {
    const data = (e as { data?: unknown }).data;
    if (typeof data === "string") return JSON.parse(data) as Record<string, unknown>;
    if (data && typeof data === "object") return data as Record<string, unknown>;
    throw e;
  }
  throw new Error("Expected the call to be refused");
}

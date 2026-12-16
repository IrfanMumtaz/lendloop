import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api, internal } from "../../convex/_generated/api";
import { signBody } from "../../convex/lib/signing";
import { makeT, runs, seedAccount, seedListing, seedLoan, seedRequest, type T } from "../factories/convex";
import { NOW, setupClock, TODAY } from "./helpers";

let fetchMock: ReturnType<typeof setupClock>;
beforeEach(() => {
  fetchMock = setupClock();
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function signedPost(t: T, path: string, body: unknown, secret = "test-secret-n8n-to-convex") {
  const raw = JSON.stringify(body);
  const headers = await signBody(secret, raw, Math.floor(Date.now() / 1000));
  return t.fetch(path, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: raw });
}

async function oneRequestRun(t: T) {
  const lender = await seedAccount(t);
  const b = await seedAccount(t);
  const listingId = await seedListing(t, lender.id);
  const requestId = await seedRequest(t, listingId, b.id, TODAY, TODAY);
  await t.withIdentity(b.identity).mutation(api.requests.cancel, { requestId });
  return (await runs(t))[0]!;
}

describe("automation runs", () => {
  it("INT-40 dispatch posts a signed body to n8n and records the execution id (BR-38)", async () => {
    const t = makeT();
    const run = await oneRequestRun(t);
    await t.action(internal.automation.dispatch, { runId: run._id, attempt: 1 });
    expect(fetchMock).toHaveBeenCalledOnce();
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://n8n.test/webhook/request-notification");
    expect((init.headers as Record<string, string>)["X-LendLoop-Signature"]).toMatch(/^sha256=[0-9a-f]{64}$/);
    expect(JSON.parse(init.body as string)).toMatchObject({ runId: run._id, event: "requestCancelledByBorrower", deliver: ["email", "log"] });
    expect((await t.run((ctx) => ctx.db.get(run._id)))!.currentExecutionId).toBe("exec-1");
  });

  it("INT-41 a rejected dispatch schedules a retry after the first delay (BR-41)", async () => {
    fetchMock.mockImplementation(async () => new Response("down", { status: 503 }));
    const t = makeT();
    const run = await oneRequestRun(t);
    await t.action(internal.automation.dispatch, { runId: run._id, attempt: 1 });
    const after = (await t.run((ctx) => ctx.db.get(run._id)))!;
    expect(after.status).toBe("retryScheduled");
    expect(after.nextAttemptAt! - NOW).toBeGreaterThanOrEqual(60_000);
    expect(after.nextAttemptAt! - NOW).toBeLessThan(61_000);
    expect(after.lastError).toContain("503");
  });

  it("INT-42 the fourth failed attempt fails the run; an Admin retry is a single attempt (BR-41, BR-42)", async () => {
    const t = makeT();
    const admin = await seedAccount(t, { role: "admin" });
    const run = await oneRequestRun(t);
    await t.run((ctx) => ctx.db.patch(run._id, { attempts: 4 }));
    await t.mutation(internal.automation.failAttempt, { runId: run._id, attempt: 4, error: "boom" });
    expect((await t.run((ctx) => ctx.db.get(run._id)))!.status).toBe("failed");
    const failed = await t.withIdentity(admin.identity).query(api.admin.failedRuns, {});
    expect(failed.items).toHaveLength(1);
    await t.withIdentity(admin.identity).mutation(api.admin.retryRun, { runId: run._id });
    let r = (await t.run((ctx) => ctx.db.get(run._id)))!;
    expect(r).toMatchObject({ status: "dispatched", attempts: 5, adminRetry: true });
    await t.mutation(internal.automation.failAttempt, { runId: run._id, attempt: 5, error: "again" });
    r = (await t.run((ctx) => ctx.db.get(run._id)))!;
    expect(r.status).toBe("failed");
  });

  it("INT-43 write-backs record the log once and deliver the run when every part is done (BR-40, BR-43)", async () => {
    const t = makeT();
    const run = await oneRequestRun(t);
    const log = { runId: run._id, part: "log", outcome: "written", message: "Sam cancelled their request." };
    expect((await signedPost(t, "/automation/write-back", log)).status).toBe(200);
    const dup = await signedPost(t, "/automation/write-back", log);
    expect(await dup.json()).toEqual({ result: "duplicate" });
    await signedPost(t, "/automation/write-back", { runId: run._id, part: "email", outcome: "sent" });
    const r = (await t.run((ctx) => ctx.db.get(run._id)))!;
    expect(r).toMatchObject({ status: "delivered", emailStatus: "sent", logStatus: "written" });
    expect(await t.run((ctx) => ctx.db.query("loggedMockNotifications").collect())).toHaveLength(1);
  });

  it("INT-44 an unsigned or badly signed call is refused before anything is read (BR-38)", async () => {
    const t = makeT();
    const run = await oneRequestRun(t);
    const body = { runId: run._id, part: "email", outcome: "sent" };
    expect((await signedPost(t, "/automation/write-back", body, "wrong")).status).toBe(401);
    expect((await t.fetch("/automation/write-back", { method: "POST", body: JSON.stringify(body) })).status).toBe(401);
    expect((await signedPost(t, "/automation/write-back", { ...body, runId: "nope" })).status).toBe(404);
  });

  it("INT-45 the overdue fetch returns each overdue loan once, ever (BR-37, BR-40)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const b = await seedAccount(t);
    const l1 = await seedListing(t, lender.id);
    const l2 = await seedListing(t, lender.id);
    await seedLoan(t, l1, b.id, "2026-12-01", "2026-12-11"); // overdue
    await seedLoan(t, l2, b.id, "2026-12-01", TODAY); // due today, not overdue
    const first = await signedPost(t, "/automation/overdue-fetch", { runDay: TODAY, executionId: "x1" });
    const json = (await first.json()) as { reminders: unknown[] };
    expect(json.reminders).toHaveLength(1);
    const again = (await (await signedPost(t, "/automation/overdue-fetch", { runDay: TODAY })).json()) as { reminders: unknown[] };
    expect(again.reminders).toHaveLength(0);
    expect((await signedPost(t, "/automation/overdue-fetch", { runDay: "2026-12-13" })).status).toBe(400);
    const daily = (await runs(t)).find((r) => r.kind === "dailyOverdue");
    expect(daily).toMatchObject({ status: "delivered", runDay: TODAY });
  });

  it("INT-46 no overdue fetch by 15:00 UTC counts as a failed daily run (BR-37)", async () => {
    const t = makeT();
    await t.mutation(internal.automation.checkDailyRun, {});
    const daily = (await runs(t)).find((r) => r.kind === "dailyOverdue");
    expect(daily).toMatchObject({ status: "retryScheduled", idempotencyKey: `daily:${TODAY}` });
  });
});

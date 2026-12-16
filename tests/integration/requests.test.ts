import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../convex/_generated/api";
import { makeT, runs, seedAccount, seedListing, seedLoan, seedRequest } from "../factories/convex";
import { errorOf, setupClock, TODAY } from "./helpers";

beforeEach(() => setupClock());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("borrow requests", () => {
  it("INT-01 a Neighbor requests a tool on the board; the lender is notified (BR-25, BR-34)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const borrower = await seedAccount(t);
    const listingId = await seedListing(t, lender.id);
    await t.withIdentity(borrower.identity).mutation(api.requests.create, { listingId, startDate: TODAY, endDate: "2026-12-14" });
    const incoming = await t.withIdentity(lender.identity).query(api.requests.incoming, {});
    expect(incoming.items).toHaveLength(1);
    const all = await runs(t);
    expect(all).toHaveLength(1);
    expect(all[0]).toMatchObject({ event: "requestCreated", status: "dispatched", attempts: 1, recipientId: lender.id });
  });

  it("INT-02 a lender can't request their own tool (BR-26)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const listingId = await seedListing(t, lender.id);
    const err = await errorOf(
      t.withIdentity(lender.identity).mutation(api.requests.create, { listingId, startDate: TODAY, endDate: TODAY }),
    );
    expect(err).toMatchObject({ kind: "refusal", rule: "BR-26" });
  });

  it("INT-03 dates in the past or reversed are refused (BR-25)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const borrower = await seedAccount(t);
    const listingId = await seedListing(t, lender.id);
    const as = t.withIdentity(borrower.identity);
    expect(await errorOf(as.mutation(api.requests.create, { listingId, startDate: "2026-12-11", endDate: TODAY }))).toMatchObject({ rule: "BR-25" });
    expect(await errorOf(as.mutation(api.requests.create, { listingId, startDate: "2026-12-14", endDate: "2026-12-13" }))).toMatchObject({ rule: "BR-25" });
  });

  it("INT-04 dates overlapping an Active loan are refused with the loan's dates (BR-28)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const a = await seedAccount(t);
    const b = await seedAccount(t);
    const listingId = await seedListing(t, lender.id);
    await seedLoan(t, listingId, a.id, TODAY, "2026-12-15");
    const err = await errorOf(
      t.withIdentity(b.identity).mutation(api.requests.create, { listingId, startDate: "2026-12-15", endDate: "2026-12-16" }),
    );
    expect(err).toMatchObject({ kind: "refusal", rule: "BR-28" });
  });

  it("INT-05 approving creates an Active loan and auto-declines overlapping Pending requests (BR-28, BR-29)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const a = await seedAccount(t);
    const b = await seedAccount(t);
    const c = await seedAccount(t);
    const listingId = await seedListing(t, lender.id);
    const ra = await seedRequest(t, listingId, a.id, TODAY, "2026-12-14");
    const rb = await seedRequest(t, listingId, b.id, "2026-12-14", "2026-12-16");
    const rc = await seedRequest(t, listingId, c.id, "2026-12-20", "2026-12-21");
    const res = await t.withIdentity(lender.identity).mutation(api.requests.approve, { requestId: ra });
    expect(res.loanId).toBeDefined();
    const statuses = await t.run(async (ctx) => Promise.all([ra, rb, rc].map(async (id) => (await ctx.db.get(id))!.status)));
    expect(statuses).toEqual(["approved", "declined", "pending"]);
    const events = (await runs(t)).map((r) => r.event).sort();
    expect(events).toEqual(["requestApproved", "requestAutoDeclined"]);
  });

  it("INT-06 only the lender can approve, and only a Pending request (BR-5, BR-27)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const a = await seedAccount(t);
    const listingId = await seedListing(t, lender.id);
    const ra = await seedRequest(t, listingId, a.id, TODAY, TODAY);
    expect(await errorOf(t.withIdentity(a.identity).mutation(api.requests.approve, { requestId: ra }))).toMatchObject({ kind: "refusal" });
    await t.withIdentity(lender.identity).mutation(api.requests.decline, { requestId: ra });
    expect(await errorOf(t.withIdentity(lender.identity).mutation(api.requests.approve, { requestId: ra }))).toMatchObject({ rule: "BR-27" });
  });

  it("INT-07 a borrower cancels with an optional reason; the lender is told why (BR-27)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const a = await seedAccount(t);
    const listingId = await seedListing(t, lender.id);
    const ra = await seedRequest(t, listingId, a.id, TODAY, TODAY);
    await t.withIdentity(a.identity).mutation(api.requests.cancel, { requestId: ra, reason: "  Found one  " });
    const [run] = await runs(t);
    expect(run).toMatchObject({ event: "requestCancelledByBorrower", recipientId: lender.id });
    expect((run!.payload as { reason?: string }).reason).toBe("Found one");
  });
});

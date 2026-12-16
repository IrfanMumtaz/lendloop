import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../convex/_generated/api";
import { makeT, runs, seedAccount, seedListing, seedLoan } from "../factories/convex";
import { errorOf, setupClock, TODAY } from "./helpers";

beforeEach(() => setupClock());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("loans", () => {
  it("INT-20 the lender marks a started loan returned; the borrower is notified (BR-31)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const b = await seedAccount(t);
    const listingId = await seedListing(t, lender.id);
    const loanId = await seedLoan(t, listingId, b.id, "2026-12-10", TODAY);
    await t.withIdentity(lender.identity).mutation(api.loans.markReturned, { loanId });
    expect((await t.run((ctx) => ctx.db.get(loanId)))!.status).toBe("returned");
    expect((await runs(t))[0]).toMatchObject({ event: "loanReturned", recipientId: b.id });
  });

  it("INT-21 a loan that hasn't started can't be marked returned, and says from when (BR-31)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const b = await seedAccount(t);
    const listingId = await seedListing(t, lender.id);
    const loanId = await seedLoan(t, listingId, b.id, "2026-12-14", "2026-12-15");
    const err = await errorOf(t.withIdentity(lender.identity).mutation(api.loans.markReturned, { loanId }));
    expect(err).toMatchObject({ rule: "BR-31", availableFrom: Date.UTC(2026, 11, 14) });
  });

  it("INT-22 either party cancels with a reason; the borrower can't mark returned (BR-30, BR-31)", async () => {
    const t = makeT();
    const lender = await seedAccount(t);
    const b = await seedAccount(t);
    const listingId = await seedListing(t, lender.id);
    const loanId = await seedLoan(t, listingId, b.id, TODAY, TODAY);
    expect(await errorOf(t.withIdentity(b.identity).mutation(api.loans.markReturned, { loanId }))).toMatchObject({ rule: "BR-31" });
    expect(await errorOf(t.withIdentity(b.identity).mutation(api.loans.cancel, { loanId, reason: " " }))).toMatchObject({ kind: "invalid" });
    await t.withIdentity(b.identity).mutation(api.loans.cancel, { loanId, reason: "Plans changed" });
    expect((await runs(t))[0]).toMatchObject({ event: "loanCancelledByBorrower", recipientId: lender.id });
    expect(await errorOf(t.withIdentity(lender.identity).mutation(api.loans.cancel, { loanId, reason: "x" }))).toMatchObject({ rule: "BR-29" });
  });

  it("INT-23 the Loans view merges both sides, newest first, and shows overdue days (BR-36)", async () => {
    const t = makeT();
    const me = await seedAccount(t);
    const other = await seedAccount(t);
    const mine = await seedListing(t, me.id);
    const theirs = await seedListing(t, other.id);
    await seedLoan(t, mine, other.id, "2026-12-01", "2026-12-09");
    await seedLoan(t, theirs, me.id, TODAY, "2026-12-13");
    const view = await t.withIdentity(me.identity).query(api.loans.listMine, {});
    expect(view.items.map((l) => l.role)).toEqual(["borrower", "lender"]);
    expect(view.items[1]!.overdue).toEqual({ days: 3 });
  });

  it("INT-24 a Blocked Neighbor sees only Active loans and can still return them (BR-45)", async () => {
    const t = makeT();
    const me = await seedAccount(t, { neighborStatus: "blocked", blockReason: "spam" });
    const other = await seedAccount(t);
    const mine = await seedListing(t, me.id);
    await seedLoan(t, mine, other.id, "2026-12-01", "2026-12-02", "returned");
    const active = await seedLoan(t, mine, other.id, "2026-12-10", TODAY);
    const view = await t.withIdentity(me.identity).query(api.loans.listMine, {});
    expect(view.items.map((l) => l._id)).toEqual([active]);
    await t.withIdentity(me.identity).mutation(api.loans.markReturned, { loanId: active });
    expect(await errorOf(t.withIdentity(me.identity).query(api.board.list, {}))).toMatchObject({ rule: "BR-45" });
  });
});

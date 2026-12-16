// Loans (BR-29 to BR-32), the Neighbor's Loans view, and automation activity (BR-43).
import { v } from "convex/values";
import type { Doc } from "./_generated/dataModel";
import { neighborMutation, neighborQuery } from "./lib/access";
import { BATCH_SIZE } from "./lib/constants";
import { limitFor, mergeNewestFirst, page, showMoreArgs } from "./lib/lists";
import { assertValid, refusal } from "./lib/refusal";
import { notify } from "./lib/runs";
import { utcDayStart, utcToday } from "./lib/time";
import { loanView } from "./lib/loanViews";
import { checkText, normalize } from "./lib/validation";

function endedRefusal(loan: Doc<"loans">, action: string) {
  const what = loan.status === "returned" ? "was already marked returned" : "was already cancelled";
  return refusal("BR-29", `This loan ${what}, so it can't be ${action}.`);
}

export const markReturned = neighborMutation({
  blockedNeighborAllowed: true, // BR-45
  args: { loanId: v.id("loans") },
  handler: async (ctx, { loanId }) => {
    const loan = await ctx.db.get(loanId);
    if (!loan || loan.lenderId !== ctx.account._id)
      throw refusal("BR-31", "Only the lender can mark this loan returned.");
    if (loan.status !== "active") throw endedRefusal(loan, "marked returned");
    if (utcToday(ctx.now) < loan.startDate)
      throw refusal("BR-31", "You can mark this returned once the loan has started.", {
        availableFrom: utcDayStart(loan.startDate),
      });
    await ctx.db.patch(loanId, { status: "returned", endedAt: ctx.now });
    const borrower = (await ctx.db.get(loan.borrowerId))!;
    const listing = await ctx.db.get(loan.listingId);
    await notify(ctx, ctx.now, {
      event: "loanReturned",
      recipient: borrower,
      loanId,
      requestId: loan.requestId,
      payload: {
        otherParty: { displayName: ctx.account.displayName ?? "" },
        listing: { name: listing?.name ?? "" },
        dateRange: { start: loan.startDate, end: loan.endDate },
      },
    });
    return { borrowerName: borrower.displayName ?? "" };
  },
});

export const cancel = neighborMutation({
  blockedNeighborAllowed: true, // BR-45
  args: { loanId: v.id("loans"), reason: v.string() },
  handler: async (ctx, { loanId, reason }) => {
    const error = checkText("loanCancelReason", reason);
    assertValid(error ? [error] : []);
    const loan = await ctx.db.get(loanId);
    const me = ctx.account._id;
    if (!loan || (loan.lenderId !== me && loan.borrowerId !== me))
      throw refusal("BR-30", "Only the lender or the borrower can cancel this loan.");
    if (loan.status !== "active") throw endedRefusal(loan, "cancelled");
    const text = normalize(reason);
    await ctx.db.patch(loanId, { status: "cancelled", cancelledById: me, cancelReason: text, endedAt: ctx.now });
    const byLender = loan.lenderId === me;
    const other = (await ctx.db.get(byLender ? loan.borrowerId : loan.lenderId))!;
    const listing = await ctx.db.get(loan.listingId);
    await notify(ctx, ctx.now, {
      event: byLender ? "loanCancelledByLender" : "loanCancelledByBorrower",
      recipient: other,
      loanId,
      requestId: loan.requestId,
      payload: {
        otherParty: { displayName: ctx.account.displayName ?? "" },
        listing: { name: listing?.name ?? "" },
        dateRange: { start: loan.startDate, end: loan.endDate },
        reason: text,
      },
    });
    return { otherName: other.displayName ?? "" };
  },
});

/** Loans view: loans where the caller is lender or borrower, newest first. A Blocked Neighbor
 * sees only Active loans (BR-45). */
export const listMine = neighborQuery({
  blockedNeighborAllowed: true,
  args: showMoreArgs,
  handler: async (ctx, { batches }) => {
    const limit = limitFor(BATCH_SIZE.loans, batches);
    const me = ctx.account._id;
    const blocked = ctx.state === "blockedNeighbor";
    const asLender = blocked
      ? ctx.db.query("loans").withIndex("by_lenderId_status", (q) => q.eq("lenderId", me).eq("status", "active"))
      : ctx.db.query("loans").withIndex("by_lenderId", (q) => q.eq("lenderId", me));
    const asBorrower = blocked
      ? ctx.db.query("loans").withIndex("by_borrowerId_status", (q) => q.eq("borrowerId", me).eq("status", "active"))
      : ctx.db.query("loans").withIndex("by_borrowerId", (q) => q.eq("borrowerId", me));
    const merged = mergeNewestFirst(
      await asLender.order("desc").take(limit + 1),
      await asBorrower.order("desc").take(limit + 1),
    );
    const { items, hasMore } = page(merged, limit);
    const out = [];
    for (const loan of items) out.push(await loanView(ctx, loan, me, ctx.now));
    return { items: out, hasMore, blocked };
  },
});

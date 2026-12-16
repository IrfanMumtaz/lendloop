// Loan view models shared by the Neighbor Loans view and the Admin loans table.
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { displayNameOf, photoUrls } from "./listings";
import { addDays, isOverdue, overdueDays, utcDayStart, utcToday } from "./time";

// ---- Automation activity (bonus, BR-43) -------------------------------------------------------

export async function loanActivity(ctx: Pick<QueryCtx, "db">, loanId: Id<"loans">) {
  const logs = await ctx.db
    .query("loggedMockNotifications")
    .withIndex("by_loanId", (q) => q.eq("loanId", loanId))
    .order("desc")
    .take(5);
  const reminder = await ctx.db
    .query("automationRuns")
    .withIndex("by_idempotencyKey", (q) => q.eq("idempotencyKey", `overdue:${loanId}`))
    .unique();
  return {
    entries: logs.map((l) => ({ event: l.event, sentAt: l.sentAt })),
    reminder: reminder
      ? { status: reminder.emailStatus === "sent" ? ("sent" as const) : reminder.status === "failed" ? ("failed" as const) : ("pending" as const) }
      : null,
  };
}

/** One loan as the Loans view shows it, from the caller's side. */
export async function loanView(ctx: Pick<QueryCtx, "db">, loan: Doc<"loans">, me: Id<"accounts">, now: number) {
  const today = utcToday(now);
  const asLender = loan.lenderId === me;
  const listing = await ctx.db.get(loan.listingId);
  const active = loan.status === "active";
  return {
    _id: loan._id,
    _creationTime: loan._creationTime,
    role: asLender ? ("lender" as const) : ("borrower" as const),
    listing: {
      name: listing?.name ?? "",
      photoUrl: listing ? (photoUrls(listing.photoIds)[0] ?? null) : null,
      gone: !listing || listing.state !== "current",
    },
    otherName: await displayNameOf(ctx, asLender ? loan.borrowerId : loan.lenderId),
    startDate: loan.startDate,
    endDate: loan.endDate,
    status: loan.status,
    overdue: isOverdue(loan, today) ? { days: overdueDays(loan.endDate, today) } : null,
    overdueFrom: active ? utcDayStart(addDays(loan.endDate, 1)) : null,
    cancelReason: loan.cancelReason ?? null,
    cancelledBy: loan.cancelledById ? (loan.cancelledById === me ? ("you" as const) : ("other" as const)) : null,
    endedAt: loan.endedAt ?? null,
    activity: await loanActivity(ctx, loan._id),
    actions: {
      markReturned:
        active && asLender
          ? today >= loan.startDate
            ? { enabled: true }
            : {
                enabled: false,
                rule: "BR-31",
                message: "You can mark this returned once the loan has started.",
                availableFrom: utcDayStart(loan.startDate),
              }
          : undefined,
      cancel: active ? { enabled: true } : undefined,
    },
  };
}


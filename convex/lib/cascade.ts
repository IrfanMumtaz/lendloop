// Side effects shared by several mutations: cancelling Pending requests when a listing leaves the
// board (BR-21) or a Neighbor is blocked (BR-46), with their notifications (BR-34).
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import { notify } from "./runs";

/** Takes a listing off the board for good: deleted by its lender or removed by an Admin. */
export async function endListing(
  ctx: MutationCtx,
  now: number,
  listing: Doc<"listings">,
  state: "deleted" | "removed",
  byId: Doc<"accounts">["_id"],
) {
  await ctx.db.patch(listing._id, {
    state,
    stateChangedById: byId,
    stateChangedAt: now,
    onBoard: false,
    photoIds: [],
  });
  if (listing.photoIds.length > 0)
    await ctx.scheduler.runAfter(0, internal.photos.deleteFiles, { publicIds: listing.photoIds });

  const pending = await ctx.db
    .query("borrowRequests")
    .withIndex("by_listingId_status", (q) => q.eq("listingId", listing._id).eq("status", "pending"))
    .collect();
  for (const r of pending) {
    await ctx.db.patch(r._id, { status: "cancelled", cancelCause: "listingGone", decidedAt: now });
    const borrower = await ctx.db.get(r.borrowerId);
    if (borrower)
      await notify(ctx, now, {
        event: "requestCancelledListingGone",
        recipient: borrower,
        requestId: r._id,
        payload: { listing: { name: listing.name }, dateRange: { start: r.startDate, end: r.endDate } },
      });
  }
}

/** BR-46: every Pending request a blocked Neighbor made or received is cancelled; the other
 * party is told only that "the other Neighbor is no longer available" (no names). */
export async function cancelPendingForBlocked(ctx: MutationCtx, now: number, blocked: Doc<"accounts">) {
  const made = await ctx.db
    .query("borrowRequests")
    .withIndex("by_borrowerId_status", (q) => q.eq("borrowerId", blocked._id).eq("status", "pending"))
    .collect();
  const received = await ctx.db
    .query("borrowRequests")
    .withIndex("by_lenderId_status", (q) => q.eq("lenderId", blocked._id).eq("status", "pending"))
    .collect();
  for (const r of [...made, ...received]) {
    await ctx.db.patch(r._id, { status: "cancelled", cancelCause: "partyBlocked", decidedAt: now });
    const otherId = r.borrowerId === blocked._id ? r.lenderId : r.borrowerId;
    const other = await ctx.db.get(otherId);
    const listing = await ctx.db.get(r.listingId);
    if (other && other.neighborStatus !== "blocked")
      await notify(ctx, now, {
        event: "requestCancelledPartyBlocked",
        recipient: other,
        requestId: r._id,
        payload: {
          listing: listing ? { name: listing.name } : undefined,
          dateRange: { start: r.startDate, end: r.endDate },
        },
      });
  }
}

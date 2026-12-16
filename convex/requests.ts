// Borrow requests (BR-25 to BR-28) and their notifications (BR-34).
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { neighborMutation, neighborQuery } from "./lib/access";
import { BATCH_SIZE } from "./lib/constants";
import { displayNameOf, photoUrls } from "./lib/listings";
import { limitFor, page, showMoreArgs } from "./lib/lists";
import { assertValid, refusal } from "./lib/refusal";
import { notify } from "./lib/runs";
import { addDays, fmtDay, isValidDay, overlaps, utcDayStart, utcToday } from "./lib/time";
import { checkText, normalize, type FieldError } from "./lib/validation";

async function activeLoanOverlapping(
  ctx: Pick<QueryCtx, "db">,
  listingId: Id<"listings">,
  range: { startDate: string; endDate: string },
) {
  const active = await ctx.db
    .query("loans")
    .withIndex("by_listingId_status", (q) => q.eq("listingId", listingId).eq("status", "active"))
    .collect();
  return active.find((l) => overlaps(l, range)) ?? null;
}

const clashMessage = (clash: Doc<"loans">, verb: string) =>
  `${verb} It's already on loan from ${fmtDay(clash.startDate)} to ${fmtDay(clash.endDate)}. Pick dates after ${fmtDay(clash.endDate)}.`;

/** Refusal for a request that is no longer Pending ("changed meanwhile", error-handling §1). */
function notPending(r: Doc<"borrowRequests">, action: string) {
  const what =
    r.status === "approved"
      ? "was already approved"
      : r.status === "declined"
        ? "was already declined"
        : "was cancelled in the meantime";
  return refusal("BR-27", `This request ${what}, so it can't be ${action}.`);
}

// ---- Create ---------------------------------------------------------------------------------

export const create = neighborMutation({
  args: { listingId: v.id("listings"), startDate: v.string(), endDate: v.string() },
  handler: async (ctx, { listingId, startDate, endDate }) => {
    const fields: FieldError[] = [];
    if (!isValidDay(startDate)) fields.push({ field: "startDate", rule: "BR-25", message: "Pick the first day you need it." });
    if (!isValidDay(endDate)) fields.push({ field: "endDate", rule: "BR-25", message: "Pick the last day you need it." });
    assertValid(fields);

    const listing = await ctx.db.get(listingId);
    if (!listing || !listing.onBoard)
      throw refusal("BR-21", "This listing is no longer on the board, so it can't be requested.");
    if (listing.lenderId === ctx.account._id)
      throw refusal("BR-26", "This is your own listing, so you can't request it.");

    const today = utcToday(ctx.now);
    if (startDate < today)
      throw refusal("BR-25", `The start date can't be before today (${fmtDay(today)} in UTC). Pick a later start date.`);
    if (endDate < startDate)
      throw refusal("BR-25", "The end date can't be before the start date. Pick an end date on or after the start date.");

    const clash = await activeLoanOverlapping(ctx, listingId, { startDate, endDate });
    if (clash) throw refusal("BR-28", clashMessage(clash, "You can't request this tool for those dates."));

    const requestId = await ctx.db.insert("borrowRequests", {
      listingId,
      borrowerId: ctx.account._id,
      lenderId: listing.lenderId,
      startDate,
      endDate,
      status: "pending",
    });
    const lender = (await ctx.db.get(listing.lenderId))!;
    await notify(ctx, ctx.now, {
      event: "requestCreated",
      recipient: lender,
      requestId,
      payload: {
        otherParty: { displayName: ctx.account.displayName ?? "" },
        listing: { name: listing.name },
        dateRange: { start: startDate, end: endDate },
      },
    });
    return { requestId, lenderName: lender.displayName ?? "" };
  },
});

// ---- Lender decisions -----------------------------------------------------------------------

async function ownIncoming(ctx: { db: MutationCtx["db"]; account: Doc<"accounts"> }, requestId: Id<"borrowRequests">) {
  const r = await ctx.db.get(requestId);
  if (!r || r.lenderId !== ctx.account._id)
    throw refusal("BR-5", "Only the lender of this listing can decide on this request.");
  return r;
}

export const approve = neighborMutation({
  args: { requestId: v.id("borrowRequests") },
  handler: async (ctx, { requestId }) => {
    const r = await ownIncoming(ctx, requestId);
    if (r.status !== "pending") throw notPending(r, "approved");
    const today = utcToday(ctx.now);
    if (r.startDate < today)
      throw refusal("BR-27", "The start date has passed, so this request can't be approved.");
    const listing = (await ctx.db.get(r.listingId))!;
    if (listing.state !== "current")
      throw refusal("BR-21", "This listing is no longer on the board, so the request can't be approved.");
    const clash = await activeLoanOverlapping(ctx, r.listingId, r);
    if (clash) throw refusal("BR-28", clashMessage(clash, "You can't approve this request for those dates."));

    const loanId = await ctx.db.insert("loans", {
      requestId,
      listingId: r.listingId,
      lenderId: r.lenderId,
      borrowerId: r.borrowerId,
      startDate: r.startDate,
      endDate: r.endDate,
      status: "active",
    });
    await ctx.db.patch(requestId, { status: "approved", decidedAt: ctx.now, loanId });
    const borrower = (await ctx.db.get(r.borrowerId))!;
    await notify(ctx, ctx.now, {
      event: "requestApproved",
      recipient: borrower,
      requestId,
      loanId,
      payload: {
        otherParty: { displayName: ctx.account.displayName ?? "" },
        listing: { name: listing.name },
        dateRange: { start: r.startDate, end: r.endDate },
      },
    });

    // BR-28: auto-decline every other overlapping Pending request on this listing.
    const pending = await ctx.db
      .query("borrowRequests")
      .withIndex("by_listingId_status", (q) => q.eq("listingId", r.listingId).eq("status", "pending"))
      .collect();
    const autoDeclined: string[] = [];
    for (const other of pending) {
      if (!overlaps(other, r)) continue;
      await ctx.db.patch(other._id, { status: "declined", decidedAt: ctx.now });
      const otherBorrower = (await ctx.db.get(other.borrowerId))!;
      autoDeclined.push(otherBorrower.displayName ?? "");
      await notify(ctx, ctx.now, {
        event: "requestAutoDeclined",
        recipient: otherBorrower,
        requestId: other._id,
        payload: {
          otherParty: { displayName: ctx.account.displayName ?? "" },
          listing: { name: listing.name },
          dateRange: { start: other.startDate, end: other.endDate },
        },
      });
    }
    return { loanId, borrowerName: borrower.displayName ?? "", autoDeclined };
  },
});

export const decline = neighborMutation({
  args: { requestId: v.id("borrowRequests") },
  handler: async (ctx, { requestId }) => {
    const r = await ownIncoming(ctx, requestId);
    if (r.status !== "pending") throw notPending(r, "declined");
    await ctx.db.patch(requestId, { status: "declined", decidedAt: ctx.now });
    const borrower = (await ctx.db.get(r.borrowerId))!;
    const listing = await ctx.db.get(r.listingId);
    await notify(ctx, ctx.now, {
      event: "requestDeclined",
      recipient: borrower,
      requestId,
      payload: {
        otherParty: { displayName: ctx.account.displayName ?? "" },
        listing: { name: listing?.name ?? "" },
        dateRange: { start: r.startDate, end: r.endDate },
      },
    });
    return { borrowerName: borrower.displayName ?? "" };
  },
});

// ---- Borrower cancels -----------------------------------------------------------------------

export const cancel = neighborMutation({
  args: { requestId: v.id("borrowRequests"), reason: v.optional(v.string()) },
  handler: async (ctx, { requestId, reason }) => {
    const error = checkText("requestCancelReason", reason ?? "");
    assertValid(error ? [error] : []);
    const r = await ctx.db.get(requestId);
    if (!r || r.borrowerId !== ctx.account._id)
      throw refusal("BR-5", "Only the Neighbor who sent this request can cancel it.");
    if (r.status !== "pending") throw notPending(r, "cancelled");
    const text = normalize(reason ?? "");
    await ctx.db.patch(requestId, {
      status: "cancelled",
      cancelCause: "borrower",
      cancelReason: text || undefined,
      decidedAt: ctx.now,
    });
    const lender = (await ctx.db.get(r.lenderId))!;
    const listing = await ctx.db.get(r.listingId);
    await notify(ctx, ctx.now, {
      event: "requestCancelledByBorrower",
      recipient: lender,
      requestId,
      payload: {
        otherParty: { displayName: ctx.account.displayName ?? "" },
        listing: { name: listing?.name ?? "" },
        dateRange: { start: r.startDate, end: r.endDate },
        ...(text ? { reason: text } : {}),
      },
    });
    return { lenderName: lender.displayName ?? "" };
  },
});

// ---- Views ------------------------------------------------------------------------------------

async function listingSummary(ctx: Pick<QueryCtx, "db">, listingId: Id<"listings">) {
  const l = await ctx.db.get(listingId);
  return {
    name: l?.name ?? "",
    photoUrl: l ? (photoUrls(l.photoIds)[0] ?? null) : null,
    gone: !l || l.state !== "current",
  };
}

/** The other party's name, except where a block cancelled the request (BR-46: names no one). */
async function otherName(ctx: Pick<QueryCtx, "db">, r: Doc<"borrowRequests">, otherId: Id<"accounts">) {
  if (r.status === "cancelled" && r.cancelCause === "partyBlocked") return null;
  return await displayNameOf(ctx, otherId);
}

/** My requests: the caller's requests as borrower, newest first. */
export const mine = neighborQuery({
  args: showMoreArgs,
  handler: async (ctx, { batches }) => {
    const limit = limitFor(BATCH_SIZE.myRequests, batches);
    const rows = await ctx.db
      .query("borrowRequests")
      .withIndex("by_borrowerId", (q) => q.eq("borrowerId", ctx.account._id))
      .order("desc")
      .take(limit + 1);
    const { items, hasMore } = page(rows, limit);
    const out = [];
    for (const r of items) {
      out.push({
        _id: r._id,
        _creationTime: r._creationTime,
        listing: await listingSummary(ctx, r.listingId),
        lenderName: await otherName(ctx, r, r.lenderId),
        startDate: r.startDate,
        endDate: r.endDate,
        status: r.status,
        cancelCause: r.cancelCause ?? null,
        cancelReason: r.cancelReason ?? null,
        decidedAt: r.decidedAt ?? null,
        actions: { cancel: r.status === "pending" ? { enabled: true } : undefined },
      });
    }
    return { items: out, hasMore };
  },
});

/** Incoming requests: requests for the caller's listings, newest first. */
export const incoming = neighborQuery({
  args: showMoreArgs,
  handler: async (ctx, { batches }) => {
    const limit = limitFor(BATCH_SIZE.incomingRequests, batches);
    const today = utcToday(ctx.now);
    const rows = await ctx.db
      .query("borrowRequests")
      .withIndex("by_lenderId", (q) => q.eq("lenderId", ctx.account._id))
      .order("desc")
      .take(limit + 1);
    const { items, hasMore } = page(rows, limit);
    const out = [];
    for (const r of items) {
      let approve: { enabled: boolean; rule?: string; message?: string; until?: number; autoDeclines?: string[] } | undefined;
      if (r.status === "pending") {
        if (r.startDate < today) {
          approve = { enabled: false, rule: "BR-27", message: "The start date has passed, so this request can't be approved." };
        } else {
          const clash = await activeLoanOverlapping(ctx, r.listingId, r);
          const pending = await ctx.db
            .query("borrowRequests")
            .withIndex("by_listingId_status", (q) => q.eq("listingId", r.listingId).eq("status", "pending"))
            .collect();
          const names: string[] = [];
          for (const o of pending)
            if (o._id !== r._id && overlaps(o, r)) names.push(await displayNameOf(ctx, o.borrowerId));
          approve = clash
            ? { enabled: false, rule: "BR-28", message: clashMessage(clash, "You can't approve this request for those dates.") }
            : { enabled: true, until: utcDayStart(addDays(r.startDate, 1)), autoDeclines: names };
        }
      }
      out.push({
        _id: r._id,
        _creationTime: r._creationTime,
        listing: await listingSummary(ctx, r.listingId),
        borrowerName: await otherName(ctx, r, r.borrowerId),
        startDate: r.startDate,
        endDate: r.endDate,
        status: r.status,
        cancelCause: r.cancelCause ?? null,
        cancelReason: r.cancelReason ?? null,
        decidedAt: r.decidedAt ?? null,
        actions: {
          approve,
          decline: r.status === "pending" ? { enabled: true } : undefined,
        },
      });
    }
    return { items: out, hasMore };
  },
});

// Admin: moderation (BR-20, BR-24, BR-44 to BR-48), the Admin views (BR-33, BR-35), invitations
// (BR-7 to BR-12), deactivation (BR-13 to BR-15) and retrying failed runs (BR-42).
// Account emails appear only in these results (BR-49).
import { v } from "convex/values";
import type { Doc, Id } from "./_generated/dataModel";
import type { QueryCtx } from "./_generated/server";
import { adminMutation, adminQuery, invitationStatus, latestInvitation } from "./lib/access";
import { cancelPendingForBlocked, endListing } from "./lib/cascade";
import { config } from "./lib/config";
import { BATCH_SIZE } from "./lib/constants";
import { refreshLenderListings } from "./lib/listings";
import { limitFor, page, showMoreArgs } from "./lib/lists";
import { loanActivity } from "./lib/loanViews";
import { assertValid, refusal } from "./lib/refusal";
import { startAttempt } from "./lib/runs";
import { isOverdue, overdueDays, utcToday } from "./lib/time";
import { checkText, normalize } from "./lib/validation";

const limit = (batches: number | undefined) => limitFor(BATCH_SIZE.admin, batches);

async function person(ctx: Pick<QueryCtx, "db">, id: Id<"accounts"> | undefined) {
  if (!id) return null;
  const a = await ctx.db.get(id);
  return a ? { _id: a._id, displayName: a.displayName ?? null, email: a.email } : null;
}

// ---- Views -----------------------------------------------------------------------------------

export const loans = adminQuery({
  args: {
    ...showMoreArgs,
    view: v.optional(
      v.union(v.literal("all"), v.literal("active"), v.literal("overdue"), v.literal("returned"), v.literal("cancelled")),
    ),
  },
  handler: async (ctx, { batches, view }) => {
    const n = limit(batches);
    const today = utcToday(ctx.now);
    const v_ = view ?? "all";
    const rows =
      v_ === "all"
        ? await ctx.db.query("loans").order("desc").take(n + 1)
        : v_ === "overdue"
          ? await ctx.db
              .query("loans")
              .withIndex("by_status_endDate", (q) => q.eq("status", "active").lt("endDate", today))
              .order("desc")
              .take(n + 1)
          : await ctx.db
              .query("loans")
              .withIndex("by_status", (q) => q.eq("status", v_))
              .order("desc")
              .take(n + 1);
    const { items, hasMore } = page(rows, n);
    const out = [];
    for (const l of items) {
      const listing = await ctx.db.get(l.listingId);
      out.push({
        _id: l._id,
        _creationTime: l._creationTime,
        listingName: listing?.name ?? "",
        listingGone: !listing || listing.state !== "current",
        lender: await person(ctx, l.lenderId),
        borrower: await person(ctx, l.borrowerId),
        startDate: l.startDate,
        endDate: l.endDate,
        status: l.status,
        overdue: isOverdue(l, today) ? { days: overdueDays(l.endDate, today) } : null,
        cancelReason: l.cancelReason ?? null,
        endedAt: l.endedAt ?? null,
        activity: await loanActivity(ctx, l._id),
      });
    }
    return { items: out, hasMore };
  },
});

export const requests = adminQuery({
  args: showMoreArgs,
  handler: async (ctx, { batches }) => {
    const n = limit(batches);
    const rows = await ctx.db.query("borrowRequests").order("desc").take(n + 1);
    const { items, hasMore } = page(rows, n);
    const out = [];
    for (const r of items) {
      const listing = await ctx.db.get(r.listingId);
      out.push({
        _id: r._id,
        _creationTime: r._creationTime,
        listingName: listing?.name ?? "",
        lender: await person(ctx, r.lenderId),
        borrower: await person(ctx, r.borrowerId),
        startDate: r.startDate,
        endDate: r.endDate,
        status: r.status,
        cancelCause: r.cancelCause ?? null,
        cancelReason: r.cancelReason ?? null,
      });
    }
    return { items: out, hasMore };
  },
});

export const notificationLog = adminQuery({
  args: showMoreArgs,
  handler: async (ctx, { batches }) => {
    const n = limit(batches);
    const rows = await ctx.db.query("loggedMockNotifications").order("desc").take(n + 1);
    const { items, hasMore } = page(rows, n);
    const out = [];
    for (const e of items)
      out.push({
        _id: e._id,
        sentAt: e.sentAt,
        event: e.event,
        message: e.message,
        recipient: await person(ctx, e.recipientId),
      });
    return { items: out, hasMore };
  },
});

export const failedRuns = adminQuery({
  args: showMoreArgs,
  handler: async (ctx, { batches }) => {
    const n = limit(batches);
    const rows = await ctx.db
      .query("automationRuns")
      .withIndex("by_status", (q) => q.eq("status", "failed"))
      .order("desc")
      .take(n + 1);
    const { items, hasMore } = page(rows, n);
    const out = [];
    for (const r of items) {
      const inv = r.invitationId ? await ctx.db.get(r.invitationId) : null;
      out.push({
        _id: r._id,
        _creationTime: r._creationTime,
        kind: r.kind,
        event: r.event ?? null,
        runDay: r.runDay ?? null,
        recipient: r.recipientId ? await person(ctx, r.recipientId) : inv ? { _id: null, displayName: null, email: inv.email } : null,
        attempts: r.attempts,
        lastError: r.lastError ?? null,
        lastAttemptAt: r.lastAttemptAt ?? null,
        missing: [
          ...(r.emailStatus !== undefined && r.emailStatus !== "sent" ? ["email"] : []),
          ...(r.logStatus !== undefined && r.logStatus !== "written" ? ["log"] : []),
        ],
      });
    }
    return { items: out, hasMore };
  },
});

export const failedRunCount = adminQuery({
  args: {},
  handler: async (ctx) =>
    (await ctx.db.query("automationRuns").withIndex("by_status", (q) => q.eq("status", "failed")).collect()).length,
});

export const neighbors = adminQuery({
  args: showMoreArgs,
  handler: async (ctx, { batches }) => {
    const n = limit(batches);
    const rows = await ctx.db
      .query("accounts")
      .withIndex("by_role", (q) => q.eq("role", "neighbor"))
      .order("desc")
      .take(n + 1);
    const { items, hasMore } = page(rows, n);
    return {
      items: items.map((a) => ({
        _id: a._id,
        _creationTime: a._creationTime,
        displayName: a.displayName ?? null,
        email: a.email,
        status: a.neighborStatus ?? "active",
        trustedLender: a.trustedLender,
        blockReason: a.blockReason ?? null,
        blockedAt: a.blockedAt ?? null,
      })),
      hasMore,
    };
  },
});

export const admins = adminQuery({
  args: showMoreArgs,
  handler: async (ctx, { batches }) => {
    const n = limit(batches);
    const rows = await ctx.db
      .query("accounts")
      .withIndex("by_role", (q) => q.eq("role", "admin"))
      .order("desc")
      .take(n + 1);
    const { items, hasMore } = page(rows, n);
    return {
      items: items.map((a) => ({
        _id: a._id,
        _creationTime: a._creationTime,
        displayName: a.displayName ?? null,
        email: a.email,
        status: a.adminStatus ?? "active",
        isYou: a._id === ctx.account._id,
      })),
      hasMore,
    };
  },
});

export const invitations = adminQuery({
  args: showMoreArgs,
  handler: async (ctx, { batches }) => {
    const n = limit(batches);
    const rows = await ctx.db.query("adminInvitations").order("desc").take(n + 1);
    const { items, hasMore } = page(rows, n);
    const out = [];
    for (const inv of items) {
      const status = invitationStatus(inv, ctx.now);
      const latest = await latestInvitation(ctx, inv.email);
      const run = await ctx.db
        .query("automationRuns")
        .withIndex("by_idempotencyKey", (q) => q.eq("idempotencyKey", `invitation:${inv._id}`))
        .unique();
      out.push({
        _id: inv._id,
        email: inv.email,
        status,
        sentAt: inv.sentAt,
        expiresAt: inv.expiresAt,
        sentBy: await person(ctx, inv.sentById),
        emailStatus: run ? (run.emailStatus === "sent" ? "sent" : run.status === "failed" ? "failed" : "sending") : null,
        actions: {
          cancel: status === "pending" ? { enabled: true } : undefined,
          release:
            (status === "expired" || status === "cancelled") && latest?._id === inv._id ? { enabled: true } : undefined,
        },
      });
    }
    return { items: out, hasMore };
  },
});

// ---- Moderation ---------------------------------------------------------------------------------

export const removeListing = adminMutation({
  args: { listingId: v.id("listings") },
  handler: async (ctx, { listingId }) => {
    const l = await ctx.db.get(listingId);
    if (!l || l.state !== "current") throw refusal("BR-20", "This listing has already been taken down.");
    // The lender is not notified of an Admin removal (BR-21).
    await endListing(ctx, ctx.now, l, "removed", ctx.account._id);
    return null;
  },
});

async function neighborAccount(ctx: { db: QueryCtx["db"] }, accountId: Id<"accounts">) {
  const a = await ctx.db.get(accountId);
  if (!a || a.role !== "neighbor") throw refusal("BR-24", "Only a Neighbor can be changed here.");
  return a;
}

export const setTrustedLender = adminMutation({
  args: { accountId: v.id("accounts"), trusted: v.boolean() },
  handler: async (ctx, { accountId, trusted }) => {
    const a = await neighborAccount(ctx, accountId);
    await ctx.db.patch(a._id, { trustedLender: trusted });
    await refreshLenderListings(ctx, (await ctx.db.get(a._id))!);
    return { displayName: a.displayName ?? a.email };
  },
});

export const blockNeighbor = adminMutation({
  args: { accountId: v.id("accounts"), reason: v.string() },
  handler: async (ctx, { accountId, reason }) => {
    const error = checkText("blockReason", reason);
    assertValid(error ? [error] : []);
    const a = await neighborAccount(ctx, accountId);
    if (a.neighborStatus === "blocked") throw refusal("BR-44", "This Neighbor is already blocked.");
    await ctx.db.patch(a._id, { neighborStatus: "blocked", blockReason: normalize(reason), blockedAt: ctx.now });
    const blocked = (await ctx.db.get(a._id))!;
    await refreshLenderListings(ctx, blocked);
    await cancelPendingForBlocked(ctx, ctx.now, blocked);
    return { displayName: a.displayName ?? a.email };
  },
});

export const unblockNeighbor = adminMutation({
  args: { accountId: v.id("accounts") },
  handler: async (ctx, { accountId }) => {
    const a = await neighborAccount(ctx, accountId);
    if (a.neighborStatus !== "blocked") throw refusal("BR-44", "This Neighbor isn't blocked.");
    await ctx.db.patch(a._id, { neighborStatus: "active", blockReason: undefined, blockedAt: undefined });
    await refreshLenderListings(ctx, (await ctx.db.get(a._id))!);
    return { displayName: a.displayName ?? a.email };
  },
});

// ---- Admin team -------------------------------------------------------------------------------

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const invite = adminMutation({
  args: { email: v.string() },
  handler: async (ctx, { email: raw }) => {
    const email = raw.trim().toLowerCase();
    if (!EMAIL_RE.test(email) || email.length > 254)
      assertValid([{ field: "email", rule: "BR-7", message: "Enter a full email address, like sam@example.com." }]);
    const account = await ctx.db
      .query("accounts")
      .withIndex("by_email", (q) => q.eq("email", email))
      .first();
    if (account?.role === "neighbor")
      throw refusal("BR-8", "This email belongs to a Neighbor, so it can't be invited. Neighbors can't become Admins.");
    if (account?.role === "admin")
      throw refusal(
        "BR-8",
        account.adminStatus === "deactivated"
          ? "This email belongs to a deactivated Admin. Reactivate them instead of inviting them."
          : "This email already belongs to an Admin.",
      );
    const latest = await latestInvitation(ctx, email);
    if (latest && invitationStatus(latest, ctx.now) === "pending")
      throw refusal("BR-8", "This email already has a Pending invitation. Cancel it first if you want to send a new one.");

    const expiresAt = ctx.now + config.invitationExpiryDays() * 86_400_000;
    const invitationId = await ctx.db.insert("adminInvitations", {
      email,
      status: "pending",
      sentById: ctx.account._id,
      sentAt: ctx.now,
      expiresAt,
    });
    const runId = await ctx.db.insert("automationRuns", {
      kind: "invitationEmail",
      idempotencyKey: `invitation:${invitationId}`,
      invitationId,
      payload: {
        recipient: { email },
        invitedBy: { displayName: ctx.account.displayName ?? "" },
        signInUrl: `${config.appBaseUrl()}/sign-in`,
        expiresAt,
      },
      emailStatus: "pending",
      status: "pending",
      attempts: 0,
      adminRetry: false,
      executionIds: [],
    });
    await startAttempt(ctx, (await ctx.db.get(runId))!, ctx.now);
    return { invitationId, email };
  },
});

async function invitationOr404(ctx: { db: QueryCtx["db"] }, id: Id<"adminInvitations">) {
  const inv = await ctx.db.get(id);
  if (!inv) throw refusal("BR-10", "That invitation doesn't exist.");
  return inv;
}

export const cancelInvitation = adminMutation({
  args: { invitationId: v.id("adminInvitations") },
  handler: async (ctx, { invitationId }) => {
    const inv = await invitationOr404(ctx, invitationId);
    const status = invitationStatus(inv, ctx.now);
    if (status !== "pending")
      throw refusal("BR-10", `This invitation is ${status === "expired" ? "already expired" : status}, so it can't be cancelled.`);
    await ctx.db.patch(invitationId, { status: "cancelled", decidedById: ctx.account._id, decidedAt: ctx.now });
    return { email: inv.email };
  },
});

export const releaseInvitation = adminMutation({
  args: { invitationId: v.id("adminInvitations") },
  handler: async (ctx, { invitationId }) => {
    const inv = await invitationOr404(ctx, invitationId);
    const status = invitationStatus(inv, ctx.now);
    if (status !== "expired" && status !== "cancelled")
      throw refusal("BR-12", "Only an Expired or Cancelled invitation can be released.");
    const latest = await latestInvitation(ctx, inv.email);
    if (latest?._id !== inv._id)
      throw refusal("BR-12", "This email has a newer invitation, so this one can't be released.");
    await ctx.db.patch(invitationId, { status: "released", decidedById: ctx.account._id, decidedAt: ctx.now });
    return { email: inv.email };
  },
});

async function adminAccount(ctx: { db: QueryCtx["db"] }, id: Id<"accounts">) {
  const a = await ctx.db.get(id);
  if (!a || a.role !== "admin") throw refusal("BR-13", "Only an Admin can be changed here.");
  return a;
}

export const deactivateAdmin = adminMutation({
  args: { accountId: v.id("accounts") },
  handler: async (ctx, { accountId }) => {
    if (accountId === ctx.account._id) throw refusal("BR-13", "You can't deactivate yourself. Ask another Admin.");
    const a = await adminAccount(ctx, accountId);
    if (a.adminStatus === "deactivated") throw refusal("BR-13", "This Admin is already deactivated.");
    await ctx.db.patch(a._id, { adminStatus: "deactivated" });
    return { displayName: a.displayName ?? a.email };
  },
});

export const reactivateAdmin = adminMutation({
  args: { accountId: v.id("accounts") },
  handler: async (ctx, { accountId }) => {
    const a = await adminAccount(ctx, accountId);
    if (a.adminStatus !== "deactivated") throw refusal("BR-15", "This Admin is already active.");
    await ctx.db.patch(a._id, { adminStatus: "active" });
    return { displayName: a.displayName ?? a.email };
  },
});

// ---- Failed runs ----------------------------------------------------------------------------------

export const retryRun = adminMutation({
  args: { runId: v.id("automationRuns") },
  handler: async (ctx, { runId }) => {
    const run: Doc<"automationRuns"> | null = await ctx.db.get(runId);
    if (!run) throw refusal("BR-42", "That run doesn't exist.");
    if (run.status !== "failed")
      throw refusal("BR-42", run.status === "delivered" ? "This run was delivered in the meantime." : "This run is already being retried.");
    // One new attempt; it delivers only the missing parts (BR-42). No new automatic retries.
    await startAttempt(ctx, run, ctx.now, true);
    return null;
  },
});

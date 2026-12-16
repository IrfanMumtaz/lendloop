// Accounts: resolution at sign-in (BR-2), the caller's state, display names (BR-49).
import { internalQuery } from "./_generated/server";
import { v } from "convex/values";
import {
  accountMutation,
  callerQuery,
  identityMutation,
  invitationStatus,
  latestInvitation,
  resolveCaller,
  stateOf,
} from "./lib/access";
import { config } from "./lib/config";
import { assertValid, refusal } from "./lib/refusal";
import { checkText, normalize } from "./lib/validation";

/** Used by neighborAction: actions have no db, so they resolve the caller through this. */
export const callerForAction = internalQuery({
  args: {},
  handler: async (ctx) => {
    const caller = await resolveCaller(ctx, Date.now());
    return { state: caller.state, accountId: caller.account?._id ?? null };
  },
});

/** The caller's state, for routing in the web app (patterns/auth-patterns.md §2). */
export const me = callerQuery({
  args: {},
  handler: async (ctx) => {
    const { state, account } = ctx.caller;
    if (!account) return { state, account: null };
    let incomingPendingCount = 0;
    if (state === "activeNeighbor") {
      const pending = await ctx.db
        .query("borrowRequests")
        .withIndex("by_lenderId_status", (q) => q.eq("lenderId", account._id).eq("status", "pending"))
        .collect();
      incomingPendingCount = pending.length;
    }
    return {
      state,
      account: {
        _id: account._id,
        displayName: account.displayName ?? null,
        role: account.role,
        trustedLender: account.trustedLender,
      },
      incomingPendingCount,
    };
  },
});

/**
 * Called by the web app once per session after sign-in. Idempotent: creates the Account if
 * missing, applies BR-2 while it has no role, and does nothing once a role is set (BR-1).
 */
export const resolve = identityMutation({
  args: {},
  handler: async (ctx) => {
    const identity = (await ctx.auth.getUserIdentity())!;
    const email = identity.email!.trim().toLowerCase();
    let account = ctx.caller.account;
    if (!account) {
      const id = await ctx.db.insert("accounts", {
        clerkUserId: identity.subject,
        email,
        role: "none",
        trustedLender: false,
      });
      account = (await ctx.db.get(id))!;
    }
    if (account.role !== "none") return { state: await stateOf(ctx, account, ctx.now) };

    // BR-2: the first matching case applies.
    if (email === config.seedAdminEmail()) {
      await ctx.db.patch(account._id, { role: "admin", adminStatus: "active" });
    } else {
      const inv = await latestInvitation(ctx, email);
      const status = inv ? invitationStatus(inv, ctx.now) : null;
      if (inv && status === "pending") {
        await ctx.db.patch(account._id, { role: "admin", adminStatus: "active" });
        await ctx.db.patch(inv._id, { status: "accepted", decidedById: account._id, decidedAt: ctx.now });
      } else if (status === "expired" || status === "cancelled") {
        // Lapsed invitee: no role, "no access" (BR-12).
      } else {
        await ctx.db.patch(account._id, { role: "neighbor", neighborStatus: "active" });
      }
    }
    const updated = (await ctx.db.get(account._id))!;
    return { state: await stateOf(ctx, updated, ctx.now) };
  },
});

/** Sets or changes the caller's display name (BR-49). Active Neighbors and active Admins only. */
export const setDisplayName = accountMutation({
  args: { displayName: v.string() },
  handler: async (ctx, { displayName }) => {
    const error = checkText("displayName", displayName);
    assertValid(error ? [error] : []);
    const name = normalize(displayName);
    if (name === ctx.account.displayName) return { displayName: name };
    if (!name) throw refusal("BR-49", "Your display name needs at least 2 characters.");
    await ctx.db.patch(ctx.account._id, { displayName: name });
    return { displayName: name };
  },
});

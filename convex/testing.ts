// Seed helpers for system and end-to-end tests (patterns/testing.md). Internal only, run with
// `npx convex run` against the test stack. They refuse unless LENDLOOP_TEST_STACK=true, except
// seedSample, which only adds sample rows.
import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { categoryV, conditionV } from "./schema";
import { config } from "./lib/config";
import { copiedFields } from "./lib/listings";
import { addDays, utcToday } from "./lib/time";

function guard() {
  if (!config.isTestStack()) throw new Error("convex/testing.ts runs only on the test stack (LENDLOOP_TEST_STACK=true)");
}

export const seedNeighbor = internalMutation({
  args: { email: v.string(), displayName: v.string(), clerkUserId: v.optional(v.string()), trustedLender: v.optional(v.boolean()) },
  handler: async (ctx, a) => {
    guard();
    const email = a.email.toLowerCase();
    const existing = await ctx.db.query("accounts").withIndex("by_email", (q) => q.eq("email", email)).first();
    if (existing) return existing._id;
    return await ctx.db.insert("accounts", {
      clerkUserId: a.clerkUserId ?? `seed_${email}`,
      email,
      displayName: a.displayName,
      role: "neighbor",
      neighborStatus: "active",
      trustedLender: a.trustedLender ?? false,
    });
  },
});

export const seedListing = internalMutation({
  args: { lenderId: v.id("accounts"), name: v.string(), category: categoryV, condition: conditionV, description: v.optional(v.string()) },
  handler: async (ctx, a) => {
    guard();
    const lender = (await ctx.db.get(a.lenderId))!;
    return await ctx.db.insert("listings", {
      lenderId: a.lenderId,
      name: a.name,
      category: a.category,
      condition: a.condition,
      description: a.description ?? "Sample listing for tests.",
      photoIds: [],
      state: "current",
      ...copiedFields("current", lender),
    });
  },
});

/** An Active loan with dates relative to UTC today; bypasses BR-25 so overdue loans can exist. */
export const seedLoan = internalMutation({
  args: { listingId: v.id("listings"), borrowerId: v.id("accounts"), startOffset: v.number(), endOffset: v.number() },
  handler: async (ctx, a) => {
    guard();
    const listing = (await ctx.db.get(a.listingId))!;
    const today = utcToday(Date.now());
    const startDate = addDays(today, a.startOffset);
    const endDate = addDays(today, a.endOffset);
    const requestId = await ctx.db.insert("borrowRequests", {
      listingId: a.listingId,
      borrowerId: a.borrowerId,
      lenderId: listing.lenderId,
      startDate,
      endDate,
      status: "approved",
      decidedAt: Date.now(),
    });
    const loanId = await ctx.db.insert("loans", {
      requestId,
      listingId: a.listingId,
      lenderId: listing.lenderId,
      borrowerId: a.borrowerId,
      startDate,
      endDate,
      status: "active",
    });
    await ctx.db.patch(requestId, { loanId });
    return loanId;
  },
});

// ---- End-to-end fixture ---------------------------------------------------------------------

const e2eUserV = v.object({ email: v.string(), clerkUserId: v.string(), displayName: v.string() });

/**
 * Resets the E2E fixture: the three E2E accounts (linked to their Clerk test users) and everything
 * the lender and borrower own, then a known set of listings and loans. Only E2E accounts are touched.
 * With `empty`, it stops after clearing, so only the sample data shows (README screenshots).
 */
export const resetE2E = internalMutation({
  args: { lender: e2eUserV, borrower: e2eUserV, admin: e2eUserV, empty: v.optional(v.boolean()) },
  handler: async (ctx, a) => {
    guard();
    const upsert = async (u: { email: string; clerkUserId: string; displayName: string }, role: "neighbor" | "admin") => {
      const email = u.email.toLowerCase();
      const existing =
        (await ctx.db.query("accounts").withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", u.clerkUserId)).first()) ??
        (await ctx.db.query("accounts").withIndex("by_email", (q) => q.eq("email", email)).first());
      const fields = role === "admin"
        ? { clerkUserId: u.clerkUserId, email, displayName: u.displayName, role, adminStatus: "active" as const, neighborStatus: undefined, trustedLender: false, blockReason: undefined }
        : { clerkUserId: u.clerkUserId, email, displayName: u.displayName, role, neighborStatus: "active" as const, adminStatus: undefined, trustedLender: false, blockReason: undefined };
      if (existing) {
        await ctx.db.patch(existing._id, fields);
        return existing._id;
      }
      return await ctx.db.insert("accounts", fields);
    };
    const lenderId = await upsert(a.lender, "neighbor");
    const borrowerId = await upsert(a.borrower, "neighbor");
    await upsert(a.admin, "admin");

    // Clear what the two Neighbors own or take part in.
    for (const who of [lenderId, borrowerId]) {
      for (const l of await ctx.db.query("loans").withIndex("by_lenderId", (q) => q.eq("lenderId", who)).collect()) await ctx.db.delete(l._id);
      for (const l of await ctx.db.query("loans").withIndex("by_borrowerId", (q) => q.eq("borrowerId", who)).collect()) await ctx.db.delete(l._id);
      for (const r of await ctx.db.query("borrowRequests").withIndex("by_lenderId", (q) => q.eq("lenderId", who)).collect()) await ctx.db.delete(r._id);
      for (const r of await ctx.db.query("borrowRequests").withIndex("by_borrowerId", (q) => q.eq("borrowerId", who)).collect()) await ctx.db.delete(r._id);
      for (const l of await ctx.db.query("listings").withIndex("by_lenderId", (q) => q.eq("lenderId", who)).collect()) await ctx.db.delete(l._id);
    }

    if (a.empty) return { today: utcToday(Date.now()) };

    const lender = (await ctx.db.get(lenderId))!;
    const listing = async (name: string, category: "powerTools" | "garden" | "handTools") =>
      await ctx.db.insert("listings", {
        lenderId, name, category, condition: "good", description: `${name} for end-to-end tests.`,
        photoIds: [], state: "current", ...copiedFields("current", lender),
      });
    const ladder = await listing("E2E Ladder", "handTools");
    const drill = await listing("E2E Drill", "powerTools");
    const saw = await listing("E2E Saw", "powerTools");
    const today = utcToday(Date.now());
    const loan = async (listingId: typeof ladder, startOffset: number, endOffset: number) => {
      const startDate = addDays(today, startOffset);
      const endDate = addDays(today, endOffset);
      const requestId = await ctx.db.insert("borrowRequests", {
        listingId, borrowerId, lenderId, startDate, endDate, status: "approved", decidedAt: Date.now(),
      });
      const loanId = await ctx.db.insert("loans", { requestId, listingId, lenderId, borrowerId, startDate, endDate, status: "active" });
      await ctx.db.patch(requestId, { loanId });
      return loanId;
    };
    await loan(drill, -2, 3);
    await loan(saw, -6, -2); // overdue by 2 days
    return { ladder, drill, saw, today };
  },
});

// ---- Sample data for looking around the dev stack ------------------------------------------

/**
 * Adds sample Neighbors (who can't sign in), listings, loans and pending requests. Runs once.
 * Unlike the helpers above it only adds rows and never changes or deletes any, so it may run on the
 * dev stack too (internal: only the deployment's admin key can call it).
 */
export const seedSample = internalMutation({
  args: {},
  handler: async (ctx) => {
    const marker = await ctx.db.query("accounts").withIndex("by_email", (q) => q.eq("email", "priya.sample@example.com")).first();
    if (marker) return { seeded: false };
    const person = async (email: string, displayName: string, trustedLender = false) =>
      await ctx.db.insert("accounts", {
        clerkUserId: `seed_${email}`, email, displayName, role: "neighbor", neighborStatus: "active", trustedLender,
      });
    const priya = await person("priya.sample@example.com", "Priya N.", true);
    const sam = await person("sam.sample@example.com", "Sam K.");
    const dana = await person("dana.sample@example.com", "Dana R.");
    const add = async (lenderId: typeof priya, name: string, category: "powerTools" | "handTools" | "garden" | "kitchen" | "camping" | "cleaning" | "other", condition: "new" | "likeNew" | "good" | "fair" | "worn", description: string) => {
      const lender = (await ctx.db.get(lenderId))!;
      return await ctx.db.insert("listings", { lenderId, name, category, condition, description, photoIds: [], state: "current", ...copiedFields("current", lender) });
    };
    const drill = await add(priya, "Cordless drill, 18V", "powerTools", "likeNew", "Two batteries and a charger. Please bring it back clean.");
    const ladder = await add(priya, "Aluminium ladder, 3 m", "handTools", "good", "Folds flat; fits in a hatchback.");
    const mower = await add(sam, "Electric lawn mower", "garden", "good", "Includes the grass box and a 20 m cable.");
    await add(sam, "Pressure washer", "cleaning", "fair", "Works well; the hose clip is a little loose.");
    const tent = await add(dana, "4-person tent", "camping", "likeNew", "Used twice. Pegs and footprint included.");
    await add(dana, "Stand mixer", "kitchen", "good", "With dough hook, whisk and paddle.");
    await add(dana, "Socket set, 40 pieces", "handTools", "new", "Metric sizes in a hard case.");

    const today = utcToday(Date.now());
    const loan = async (listingId: typeof drill, lenderId: typeof priya, borrowerId: typeof priya, s: number, e: number) => {
      const startDate = addDays(today, s), endDate = addDays(today, e);
      const requestId = await ctx.db.insert("borrowRequests", { listingId, borrowerId, lenderId, startDate, endDate, status: "approved", decidedAt: Date.now() });
      const loanId = await ctx.db.insert("loans", { requestId, listingId, lenderId, borrowerId, startDate, endDate, status: "active" });
      await ctx.db.patch(requestId, { loanId });
    };
    await loan(drill, priya, sam, -1, 4);
    await loan(mower, sam, dana, -7, -3); // overdue
    const pending = async (listingId: typeof drill, lenderId: typeof priya, borrowerId: typeof priya, s: number, e: number) =>
      await ctx.db.insert("borrowRequests", { listingId, borrowerId, lenderId, startDate: addDays(today, s), endDate: addDays(today, e), status: "pending" });
    await pending(ladder, priya, dana, 2, 5);
    await pending(tent, dana, sam, 7, 10);
    return { seeded: true };
  },
});

/**
 * Sets the photos of sample listings (the ones seedSample added). Photos are already uploaded to
 * Cloudinary; only listings whose lender is a sample Neighbor ("seed_" Clerk ID) are changed.
 */
export const setSamplePhotos = internalMutation({
  args: { items: v.array(v.object({ name: v.string(), photoIds: v.array(v.string()) })) },
  handler: async (ctx, { items }) => {
    const done: string[] = [];
    for (const { name, photoIds } of items) {
      const matches = (await ctx.db.query("listings").collect()).filter((l) => l.name === name && l.state === "current");
      for (const l of matches) {
        const lender = await ctx.db.get(l.lenderId);
        if (!lender?.clerkUserId.startsWith("seed_")) continue;
        await ctx.db.patch(l._id, { photoIds });
        done.push(name);
      }
    }
    return { updated: done };
  },
});

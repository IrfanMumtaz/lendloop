// Listings: create, edit, delete (BR-17 to BR-21), My listings, listing detail.
import { v } from "convex/values";
import { internalMutation, internalQuery, type MutationCtx, type QueryCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { memberQuery, neighborAction, neighborMutation, neighborQuery, resolveCaller } from "./lib/access";
import { endListing } from "./lib/cascade";
import { checkPhoto, deletePhotos } from "./lib/cloudinary";
import { BATCH_SIZE, CATEGORIES, CONDITIONS, MAX_PHOTOS } from "./lib/constants";
import { availabilityOf, copiedFields, displayNameOf, photoUrls } from "./lib/listings";
import { limitFor, page, showMoreArgs } from "./lib/lists";
import { assertValid, refusal } from "./lib/refusal";
import { checkChoice, checkText, collect, normalize } from "./lib/validation";

const listingFields = {
  name: v.string(),
  category: v.string(),
  condition: v.string(),
  description: v.string(),
  photoIds: v.array(v.string()),
};

type ListingInput = { name: string; category: string; condition: string; description: string; photoIds: string[] };

function validateFields(input: ListingInput) {
  assertValid(
    collect(
      checkText("listingName", input.name),
      checkChoice("category", "BR-17", CATEGORIES, input.category, "category"),
      checkChoice("condition", "BR-17", CONDITIONS, input.condition, "condition"),
      checkText("description", input.description),
    ),
  );
  if (input.photoIds.length > MAX_PHOTOS)
    throw refusal("BR-17", "A listing can have at most 3 photos. Remove one before adding another.");
  if (new Set(input.photoIds).size !== input.photoIds.length)
    throw refusal("BR-17", "The same photo was added twice. Remove one copy.");
}

/** Re-checks new photos through the Cloudinary Admin API; deletes and refuses any that fail (BR-17). */
async function recheckPhotos(newIds: string[]) {
  for (const [i, id] of newIds.entries()) {
    const result = await checkPhoto(id);
    if (result.ok) continue;
    try {
      await deletePhotos(newIds.slice(i));
    } catch (e) {
      console.error("listings: deleting refused photos failed", String(e));
    }
    switch (result.reason) {
      case "format":
        throw refusal("BR-17", "Photos must be JPEG, PNG or WebP. Choose a different file.");
      case "size":
        throw refusal("BR-17", "Each photo can be at most 2 MB. Choose a smaller file.");
      default:
        throw refusal("BR-17", "That photo didn't finish uploading. Add it again.");
    }
  }
}

// ---- Create ---------------------------------------------------------------------------------

export const create = neighborAction({
  args: listingFields,
  handler: async (ctx, input): Promise<Id<"listings">> => {
    validateFields(input);
    await recheckPhotos(input.photoIds);
    return await ctx.runMutation(internal.listings.insertListing, { ...input, lenderId: ctx.accountId });
  },
});

async function activeNeighbor(ctx: MutationCtx, accountId: Id<"accounts">) {
  const caller = await resolveCaller(ctx, Date.now());
  if (caller.state !== "activeNeighbor" || caller.account?._id !== accountId)
    throw refusal("BR-3", "Your account changed while saving, so nothing was saved. Reload and try again.");
  return caller.account;
}

export const insertListing = internalMutation({
  args: { ...listingFields, lenderId: v.id("accounts") },
  handler: async (ctx, a) => {
    const lender = await activeNeighbor(ctx, a.lenderId);
    return await ctx.db.insert("listings", {
      lenderId: lender._id,
      name: normalize(a.name),
      category: a.category as Doc<"listings">["category"],
      condition: a.condition as Doc<"listings">["condition"],
      description: normalize(a.description),
      photoIds: a.photoIds,
      state: "current",
      ...copiedFields("current", lender),
    });
  },
});

// ---- Edit -------------------------------------------------------------------------------------

export const ownListing = internalQuery({
  args: { listingId: v.id("listings"), accountId: v.id("accounts") },
  handler: async (ctx, { listingId, accountId }) => {
    const l = await ctx.db.get(listingId);
    if (!l || l.lenderId !== accountId || l.state !== "current") return null;
    return { photoIds: l.photoIds };
  },
});

export const update = neighborAction({
  args: { listingId: v.id("listings"), ...listingFields },
  handler: async (ctx, { listingId, ...input }): Promise<null> => {
    validateFields(input);
    const current = await ctx.runQuery(internal.listings.ownListing, { listingId, accountId: ctx.accountId });
    if (!current) throw refusal("BR-19", "Only the lender can edit this listing, and only while it's on the board.");
    const added = input.photoIds.filter((id) => !current.photoIds.includes(id));
    await recheckPhotos(added);
    const removed = current.photoIds.filter((id) => !input.photoIds.includes(id));
    await ctx.runMutation(internal.listings.applyUpdate, { ...input, listingId, lenderId: ctx.accountId });
    if (removed.length > 0) await ctx.scheduler.runAfter(0, internal.photos.deleteFiles, { publicIds: removed });
    return null;
  },
});

export const applyUpdate = internalMutation({
  args: { listingId: v.id("listings"), lenderId: v.id("accounts"), ...listingFields },
  handler: async (ctx, { listingId, lenderId, ...a }) => {
    await activeNeighbor(ctx, lenderId);
    const l = await ctx.db.get(listingId);
    if (!l || l.lenderId !== lenderId || l.state !== "current")
      throw refusal("BR-19", "This listing is no longer on the board, so it can't be edited.");
    await ctx.db.patch(listingId, {
      name: normalize(a.name),
      category: a.category as Doc<"listings">["category"],
      condition: a.condition as Doc<"listings">["condition"],
      description: normalize(a.description),
      photoIds: a.photoIds,
    });
  },
});

// ---- Delete (lender) ------------------------------------------------------------------------

async function hasActiveLoan(ctx: Pick<QueryCtx, "db">, listingId: Id<"listings">) {
  const loan = await ctx.db
    .query("loans")
    .withIndex("by_listingId_status", (q) => q.eq("listingId", listingId).eq("status", "active"))
    .first();
  return loan !== null;
}

export const remove = neighborMutation({
  args: { listingId: v.id("listings") },
  handler: async (ctx, { listingId }) => {
    const l = await ctx.db.get(listingId);
    if (!l || l.lenderId !== ctx.account._id)
      throw refusal("BR-19", "Only the lender can delete this listing.");
    if (l.state !== "current") throw refusal("BR-21", "This listing has already been taken down.");
    if (await hasActiveLoan(ctx, listingId))
      throw refusal("BR-19", "You can delete this listing once its loan ends.");
    const pending = await ctx.db
      .query("borrowRequests")
      .withIndex("by_listingId_status", (q) => q.eq("listingId", listingId).eq("status", "pending"))
      .collect();
    await endListing(ctx, ctx.now, l, "deleted", ctx.account._id);
    return { cancelledRequests: pending.length };
  },
});

// ---- Views --------------------------------------------------------------------------------

export const mine = neighborQuery({
  args: showMoreArgs,
  handler: async (ctx, { batches }) => {
    const limit = limitFor(BATCH_SIZE.myListings, batches);
    const rows = await ctx.db
      .query("listings")
      .withIndex("by_lenderId_state", (q) => q.eq("lenderId", ctx.account._id).eq("state", "current"))
      .order("desc")
      .take(limit + 1);
    const { items, hasMore } = page(rows, limit);
    const out = [];
    for (const l of items) {
      const activeLoan = await hasActiveLoan(ctx, l._id);
      const pending = await ctx.db
        .query("borrowRequests")
        .withIndex("by_listingId_status", (q) => q.eq("listingId", l._id).eq("status", "pending"))
        .collect();
      out.push({
        _id: l._id,
        _creationTime: l._creationTime,
        name: l.name,
        category: l.category,
        condition: l.condition,
        photoUrl: photoUrls(l.photoIds)[0] ?? null,
        availability: await availabilityOf(ctx, l._id, ctx.now),
        pendingRequests: pending.length,
        actions: {
          edit: { enabled: true },
          delete: activeLoan
            ? { enabled: false, rule: "BR-19", message: "You can delete this listing once its loan ends." }
            : { enabled: true },
        },
      });
    }
    return { items: out, hasMore };
  },
});

/** Listing detail for signed-in callers (board, request screen, edit form). */
export const get = memberQuery({
  args: { listingId: v.id("listings") },
  handler: async (ctx, { listingId }) => {
    const l = await ctx.db.get(listingId);
    if (!l) return null;
    const isOwner = l.lenderId === ctx.account._id;
    if (!l.onBoard && !isOwner) return null;
    if (l.state !== "current") return null;
    const lender = await ctx.db.get(l.lenderId);
    const activeLoans = await ctx.db
      .query("loans")
      .withIndex("by_listingId_status", (q) => q.eq("listingId", l._id).eq("status", "active"))
      .collect();
    const isNeighbor = ctx.state === "activeNeighbor";
    return {
      _id: l._id,
      name: l.name,
      category: l.category,
      condition: l.condition,
      description: l.description,
      photoIds: isOwner ? l.photoIds : [],
      photoUrls: photoUrls(l.photoIds),
      availability: await availabilityOf(ctx, l._id, ctx.now),
      lenderName: await displayNameOf(ctx, l.lenderId),
      trusted: lender?.trustedLender === true && lender.neighborStatus !== "blocked",
      isOwner,
      // Booked dates help the borrower pick dates that won't be refused (BR-28).
      bookedRanges: activeLoans
        .map((x) => ({ start: x.startDate, end: x.endDate }))
        .sort((a, b) => (a.start < b.start ? -1 : 1)),
      actions: {
        request: isNeighbor && !isOwner ? { enabled: true } : undefined,
        edit: isOwner ? { enabled: true } : undefined,
        delete: isOwner
          ? activeLoans.length > 0
            ? { enabled: false, rule: "BR-19", message: "You can delete this listing once its loan ends." }
            : { enabled: true }
          : undefined,
        remove: ctx.state === "activeAdmin" ? { enabled: true } : undefined,
      },
    };
  },
});

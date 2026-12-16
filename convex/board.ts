// Signed-in browsing (BR-22): every listing on the board, Trusted Lenders first, then newest.
import { v } from "convex/values";
import { memberQuery } from "./lib/access";
import { BATCH_SIZE, CATEGORIES } from "./lib/constants";
import { availabilityOf, displayNameOf, photoUrls } from "./lib/listings";
import { limitFor, page, showMoreArgs } from "./lib/lists";
import type { Doc } from "./_generated/dataModel";

export const list = memberQuery({
  args: { ...showMoreArgs, category: v.optional(v.string()) },
  handler: async (ctx, { batches, category }) => {
    const limit = limitFor(BATCH_SIZE.board, batches);
    const cat = category && (CATEGORIES as readonly string[]).includes(category)
      ? (category as Doc<"listings">["category"])
      : null;
    const rows = cat
      ? await ctx.db
          .query("listings")
          .withIndex("by_onBoard_category_trustRank", (q) => q.eq("onBoard", true).eq("category", cat))
          .order("desc")
          .take(limit + 1)
      : await ctx.db
          .query("listings")
          .withIndex("by_onBoard_trustRank", (q) => q.eq("onBoard", true))
          .order("desc")
          .take(limit + 1);
    const { items, hasMore } = page(rows, limit);
    const out = [];
    for (const l of items) {
      out.push({
        _id: l._id,
        name: l.name,
        category: l.category,
        condition: l.condition,
        photoUrl: photoUrls(l.photoIds)[0] ?? null,
        availability: await availabilityOf(ctx, l._id, ctx.now),
        trusted: l.trustRank === 1,
        lenderName: await displayNameOf(ctx, l.lenderId),
        isOwn: l.lenderId === ctx.account._id,
      });
    }
    return { items: out, hasMore };
  },
});

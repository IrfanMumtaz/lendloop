// The public page (BR-6): every listing on the board, newest first, with name, category,
// photo and availability only. Never a display name, email, Trusted badge or grouping.
import { publicQuery } from "./lib/access";
import { availabilityOf, photoUrls } from "./lib/listings";

export const listings = publicQuery({
  args: {},
  handler: async (ctx) => {
    const rows = await ctx.db
      .query("listings")
      .withIndex("by_onBoard", (q) => q.eq("onBoard", true))
      .order("desc")
      .collect();
    const out = [];
    for (const l of rows) {
      out.push({
        _id: l._id,
        name: l.name,
        category: l.category,
        photoUrl: photoUrls(l.photoIds)[0] ?? null,
        availability: await availabilityOf(ctx, l._id, ctx.now),
      });
    }
    return out;
  },
});

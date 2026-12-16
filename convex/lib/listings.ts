// Listing helpers: copied index fields (patterns/db-schema-conventions.md §3), availability
// (BR-23) and photo URLs.
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { config } from "./config";
import { coversDay, utcToday } from "./time";

/** onBoard: current and the lender isn't Blocked (BR-46, BR-48). trustRank: Trusted Lender (BR-22). */
export function copiedFields(state: Doc<"listings">["state"], lender: Doc<"accounts">) {
  return {
    onBoard: state === "current" && lender.neighborStatus !== "blocked",
    trustRank: (lender.trustedLender ? 1 : 0) as 0 | 1,
  };
}

/** Updates every listing of a lender after a block, unblock or Trusted Lender change (BR-24). */
export async function refreshLenderListings(ctx: MutationCtx, lender: Doc<"accounts">) {
  const listings = await ctx.db
    .query("listings")
    .withIndex("by_lenderId", (q) => q.eq("lenderId", lender._id))
    .collect();
  for (const l of listings) {
    const next = copiedFields(l.state, lender);
    if (next.onBoard !== l.onBoard || next.trustRank !== l.trustRank) await ctx.db.patch(l._id, next);
  }
}

export type Availability = "available" | "onLoan";

/** BR-23: On loan when an Active loan covers today (UTC) or an Active loan is overdue. */
export async function availabilityOf(
  ctx: Pick<QueryCtx, "db">,
  listingId: Id<"listings">,
  now: number,
): Promise<Availability> {
  const today = utcToday(now);
  const active = await ctx.db
    .query("loans")
    .withIndex("by_listingId_status", (q) => q.eq("listingId", listingId).eq("status", "active"))
    .collect();
  return active.some((l) => coversDay(l, today) || l.endDate < today) ? "onLoan" : "available";
}

export function photoUrl(publicId: string): string | null {
  const cloud = config.cloudinaryCloudName();
  if (!cloud) return null;
  return `https://res.cloudinary.com/${cloud}/image/upload/${publicId}`;
}

export const photoUrls = (ids: string[]) => ids.map(photoUrl).filter((u): u is string => u !== null);

/** The display name of an account, read at query time (BR-49). */
export async function displayNameOf(ctx: Pick<QueryCtx, "db">, id: Id<"accounts">): Promise<string> {
  const a = await ctx.db.get(id);
  return a?.displayName ?? "";
}

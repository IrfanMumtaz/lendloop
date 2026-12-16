// Factories for integration tests: build accounts, listings, requests and loans through
// convex-test's t.run, and give each account an identity to call functions with.
import { convexTest } from "convex-test";
import schema from "../../convex/schema";
import type { Doc, Id } from "../../convex/_generated/dataModel";

export const modules = import.meta.glob("../../convex/**/*.ts");

export function makeT() {
  return convexTest(schema, modules);
}
export type T = ReturnType<typeof makeT>;

let seq = 0;

export type Seeded = { id: Id<"accounts">; identity: { subject: string; email: string; emailVerified: true; tokenIdentifier: string } };

export async function seedAccount(
  t: T,
  opts: Partial<Omit<Doc<"accounts">, "_id" | "_creationTime">> & { email?: string } = {},
): Promise<Seeded> {
  seq += 1;
  const email = (opts.email ?? `neighbor${seq}@example.com`).toLowerCase();
  const clerkUserId = opts.clerkUserId ?? `user_${seq}`;
  const id = await t.run(async (ctx) =>
    ctx.db.insert("accounts", {
      clerkUserId,
      email,
      displayName: opts.displayName === undefined ? `Neighbor ${seq}` : opts.displayName,
      role: opts.role ?? "neighbor",
      neighborStatus: opts.role === "admin" || opts.role === "none" ? undefined : (opts.neighborStatus ?? "active"),
      adminStatus: opts.role === "admin" ? (opts.adminStatus ?? "active") : undefined,
      trustedLender: opts.trustedLender ?? false,
      blockReason: opts.blockReason,
    }),
  );
  return { id, identity: identityFor(clerkUserId, email) };
}

export const identityFor = (subject: string, email: string) => ({
  subject,
  email,
  emailVerified: true as const,
  tokenIdentifier: `https://clerk.test|${subject}`,
});

export async function seedListing(
  t: T,
  lenderId: Id<"accounts">,
  opts: Partial<Omit<Doc<"listings">, "_id" | "_creationTime" | "lenderId">> = {},
) {
  return await t.run(async (ctx) => {
    const lender = (await ctx.db.get(lenderId))!;
    const state = opts.state ?? "current";
    return ctx.db.insert("listings", {
      lenderId,
      name: opts.name ?? "Cordless drill",
      category: opts.category ?? "powerTools",
      condition: opts.condition ?? "good",
      description: opts.description ?? "18V, two batteries.",
      photoIds: opts.photoIds ?? [],
      state,
      onBoard: opts.onBoard ?? (state === "current" && lender.neighborStatus !== "blocked"),
      trustRank: opts.trustRank ?? (lender.trustedLender ? 1 : 0),
    });
  });
}

export async function seedRequest(
  t: T,
  listingId: Id<"listings">,
  borrowerId: Id<"accounts">,
  startDate: string,
  endDate: string,
  status: Doc<"borrowRequests">["status"] = "pending",
) {
  return await t.run(async (ctx) => {
    const listing = (await ctx.db.get(listingId))!;
    return ctx.db.insert("borrowRequests", { listingId, borrowerId, lenderId: listing.lenderId, startDate, endDate, status });
  });
}

export async function seedLoan(
  t: T,
  listingId: Id<"listings">,
  borrowerId: Id<"accounts">,
  startDate: string,
  endDate: string,
  status: Doc<"loans">["status"] = "active",
) {
  const requestId = await seedRequest(t, listingId, borrowerId, startDate, endDate, "approved");
  return await t.run(async (ctx) => {
    const listing = (await ctx.db.get(listingId))!;
    const loanId = await ctx.db.insert("loans", {
      requestId,
      listingId,
      lenderId: listing.lenderId,
      borrowerId,
      startDate,
      endDate,
      status,
    });
    await ctx.db.patch(requestId, { loanId });
    return loanId;
  });
}

export async function runs(t: T) {
  return await t.run(async (ctx) => ctx.db.query("automationRuns").collect());
}

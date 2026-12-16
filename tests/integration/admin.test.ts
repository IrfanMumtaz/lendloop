import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "../../convex/_generated/api";
import { identityFor, makeT, runs, seedAccount, seedListing, seedRequest } from "../factories/convex";
import { errorOf, setupClock, TODAY } from "./helpers";

beforeEach(() => setupClock());
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("accounts and Admin", () => {
  it("INT-60 first sign-in: the seed email becomes Admin, anyone else a Neighbor (BR-2)", async () => {
    const t = makeT();
    await t.withIdentity(identityFor("u_admin", "seed-admin@example.com")).mutation(api.accounts.resolve, {});
    await t.withIdentity(identityFor("u_n", "someone@example.com")).mutation(api.accounts.resolve, {});
    const accounts = await t.run((ctx) => ctx.db.query("accounts").collect());
    expect(accounts.map((a) => [a.email, a.role])).toEqual([
      ["seed-admin@example.com", "admin"],
      ["someone@example.com", "neighbor"],
    ]);
    const me = await t.withIdentity(identityFor("u_n", "someone@example.com")).query(api.accounts.me, {});
    expect(me.state).toBe("needsDisplayName");
  });

  it("INT-61 an invited email signs in as Admin; a Neighbor's email can't be invited (BR-8, BR-9)", async () => {
    const t = makeT();
    const admin = await seedAccount(t, { role: "admin" });
    const neighbor = await seedAccount(t);
    await t.withIdentity(admin.identity).mutation(api.admin.invite, { email: " New@Example.com " });
    expect((await runs(t))[0]).toMatchObject({ kind: "invitationEmail", status: "dispatched" });
    const n = await t.run((ctx) => ctx.db.get(neighbor.id));
    expect(await errorOf(t.withIdentity(admin.identity).mutation(api.admin.invite, { email: n!.email }))).toMatchObject({ rule: "BR-8" });
    expect(await errorOf(t.withIdentity(admin.identity).mutation(api.admin.invite, { email: "new@example.com" }))).toMatchObject({ rule: "BR-8" });
    await t.withIdentity(identityFor("u_new", "new@example.com")).mutation(api.accounts.resolve, {});
    const created = await t.run((ctx) => ctx.db.query("accounts").withIndex("by_email", (q) => q.eq("email", "new@example.com")).unique());
    expect(created!.role).toBe("admin");
  });

  it("INT-62 blocking takes listings off the board and cancels Pending requests both ways (BR-44, BR-46)", async () => {
    const t = makeT();
    const admin = await seedAccount(t, { role: "admin" });
    const bad = await seedAccount(t);
    const other = await seedAccount(t);
    const badListing = await seedListing(t, bad.id);
    const otherListing = await seedListing(t, other.id);
    const r1 = await seedRequest(t, badListing, other.id, TODAY, TODAY);
    const r2 = await seedRequest(t, otherListing, bad.id, TODAY, TODAY);
    expect(await errorOf(t.withIdentity(admin.identity).mutation(api.admin.blockNeighbor, { accountId: bad.id, reason: "" }))).toMatchObject({ kind: "invalid" });
    await t.withIdentity(admin.identity).mutation(api.admin.blockNeighbor, { accountId: bad.id, reason: "Spam listings" });
    const [l, q1, q2] = await t.run(async (ctx) => [await ctx.db.get(badListing), await ctx.db.get(r1), await ctx.db.get(r2)] as const);
    expect(l!.onBoard).toBe(false);
    expect([q1!.status, q1!.cancelCause, q2!.status]).toEqual(["cancelled", "partyBlocked", "cancelled"]);
    const board = await t.withIdentity(other.identity).query(api.board.list, {});
    expect(board.items.map((i) => i._id)).toEqual([otherListing]);
  });

  it("INT-63 an Admin can't deactivate themself; a deactivated Admin is refused (BR-13, BR-14)", async () => {
    const t = makeT();
    const a1 = await seedAccount(t, { role: "admin" });
    const a2 = await seedAccount(t, { role: "admin" });
    expect(await errorOf(t.withIdentity(a1.identity).mutation(api.admin.deactivateAdmin, { accountId: a1.id }))).toMatchObject({ rule: "BR-13" });
    await t.withIdentity(a1.identity).mutation(api.admin.deactivateAdmin, { accountId: a2.id });
    expect(await errorOf(t.withIdentity(a2.identity).query(api.admin.neighbors, {}))).toMatchObject({ rule: "BR-14" });
  });

  it("INT-64 an Admin can't use Neighbor functions, and a Neighbor can't use Admin ones (BR-3, BR-4)", async () => {
    const t = makeT();
    const admin = await seedAccount(t, { role: "admin" });
    const n = await seedAccount(t);
    expect(await errorOf(t.withIdentity(admin.identity).query(api.loans.listMine, {}))).toMatchObject({ rule: "BR-4" });
    expect(await errorOf(t.withIdentity(n.identity).query(api.admin.loans, {}))).toMatchObject({ rule: "BR-3" });
    expect(await errorOf(t.query(api.board.list, {}))).toMatchObject({ rule: "BR-3" });
  });
});

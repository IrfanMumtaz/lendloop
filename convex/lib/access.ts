/* eslint-disable @typescript-eslint/no-explicit-any -- Convex's generic registration types can't
   express wrapped handlers; each builder's return type is declared explicitly instead. */
// Access builders (patterns/auth-patterns.md §3). Every public Convex function is defined with
// exactly one of these. Each resolves the caller and refuses before the handler runs (BR-3).
import type { ObjectType, PropertyValidators } from "convex/values";
import type { RegisteredAction, RegisteredMutation, RegisteredQuery } from "convex/server";
import {
  action,
  mutation,
  query,
  type ActionCtx,
  type MutationCtx,
  type QueryCtx,
} from "../_generated/server";
import { internal } from "../_generated/api";
import type { Doc, Id } from "../_generated/dataModel";
import { refusal } from "./refusal";

export type CallerState =
  | "visitor"
  | "unverified"
  | "unresolved"
  | "noRole"
  | "lapsedInvitee"
  | "deactivatedAdmin"
  | "blockedNeighbor"
  | "needsDisplayName"
  | "activeNeighbor"
  | "activeAdmin";

type Reader = Pick<QueryCtx, "db" | "auth">;

export type Caller = {
  state: CallerState;
  account: Doc<"accounts"> | null;
};

/** The latest Admin invitation for an email (newest first through the index). */
export async function latestInvitation(ctx: Pick<QueryCtx, "db">, email: string) {
  return await ctx.db
    .query("adminInvitations")
    .withIndex("by_email", (q) => q.eq("email", email))
    .order("desc")
    .first();
}

/** Effective invitation status: Expired is derived (BR-9). */
export function invitationStatus(inv: Doc<"adminInvitations">, now: number) {
  if (inv.status === "pending" && inv.expiresAt <= now) return "expired" as const;
  return inv.status;
}

export async function stateOf(
  ctx: Pick<QueryCtx, "db">,
  account: Doc<"accounts">,
  now: number,
): Promise<CallerState> {
  if (account.role === "none") {
    const inv = await latestInvitation(ctx, account.email);
    const s = inv ? invitationStatus(inv, now) : null;
    return s === "expired" || s === "cancelled" ? "lapsedInvitee" : "noRole";
  }
  if (account.role === "admin") {
    if (account.adminStatus === "deactivated") return "deactivatedAdmin";
    return account.displayName ? "activeAdmin" : "needsDisplayName";
  }
  if (account.neighborStatus === "blocked") return "blockedNeighbor";
  return account.displayName ? "activeNeighbor" : "needsDisplayName";
}

export async function resolveCaller(ctx: Reader, now: number): Promise<Caller> {
  const identity = await ctx.auth.getUserIdentity();
  if (!identity) return { state: "visitor", account: null };
  if (identity.emailVerified !== true || !identity.email) return { state: "unverified", account: null };
  const account = await ctx.db
    .query("accounts")
    .withIndex("by_clerkUserId", (q) => q.eq("clerkUserId", identity.subject))
    .unique();
  if (!account) return { state: "unresolved", account: null };
  return { state: await stateOf(ctx, account, now), account };
}

/** The refusal for a caller state that a builder does not let through. */
export function refuseState(state: CallerState, wanted: "neighbor" | "admin" | "member" | "account") {
  switch (state) {
    case "visitor":
      return refusal("BR-3", "Sign in to do that.");
    case "unverified":
      return refusal("BR-3", "We couldn't confirm your email address. Sign out and sign in again.");
    case "unresolved":
    case "noRole":
      return refusal("BR-2", "We're still setting up your account. Reload the page and try again.");
    case "lapsedInvitee":
      return refusal(
        "BR-12",
        "Your Admin invitation is no longer valid, so you don't have access. Ask an Admin to invite you again or to release your invitation.",
      );
    case "deactivatedAdmin":
      return refusal("BR-14", "Your Admin account is deactivated, so you can't do this.");
    case "blockedNeighbor":
      return refusal("BR-45", "Your account is blocked. You can only finish your Active loans.");
    case "needsDisplayName":
      return refusal("BR-49", "Set your display name first, then you can carry on.");
    case "activeAdmin":
      return wanted === "neighbor"
        ? refusal("BR-4", "Admins moderate the board and can't lend or borrow.")
        : refusal("BR-3", "You can't do that.");
    case "activeNeighbor":
      return refusal("BR-3", "Only Admins can do that.");
  }
}

type WithCaller<C> = C & { now: number; caller: Caller };
type WithAccount<C> = C & { now: number; account: Doc<"accounts">; state: CallerState };

type Def<A extends PropertyValidators, Ctx, R> = {
  args: A;
  handler: (ctx: Ctx, args: ObjectType<A>) => Promise<R>;
};

// ---- Visitor-safe -----------------------------------------------------------------------

/** Open to everyone. Must return only public fields (BR-6). */
export function publicQuery<A extends PropertyValidators, R>(def: Def<A, QueryCtx & { now: number }, R>): RegisteredQuery<"public", ObjectType<A>, Promise<R>> {
  return (query as any)({
    args: def.args,
    handler: (ctx: QueryCtx, args: any) => def.handler({ ...ctx, now: Date.now() }, args as ObjectType<A>),
  });
}

// ---- Any signed-in caller, with the states each function allows ------------------------

/** For accounts.me and similar: gets the caller whatever their state. */
export function callerQuery<A extends PropertyValidators, R>(def: Def<A, WithCaller<QueryCtx>, R>): RegisteredQuery<"public", ObjectType<A>, Promise<R>> {
  return (query as any)({
    args: def.args,
    handler: async (ctx: any, args: any) => {
      const now = Date.now();
      const caller = await resolveCaller(ctx, now);
      return def.handler({ ...ctx, now, caller }, args as ObjectType<A>);
    },
  });
}

/** For accounts.resolve: signed-in with a verified email; the Account may not exist yet. */
export function identityMutation<A extends PropertyValidators, R>(def: Def<A, WithCaller<MutationCtx>, R>): RegisteredMutation<"public", ObjectType<A>, Promise<R>> {
  return (mutation as any)({
    args: def.args,
    handler: async (ctx: any, args: any) => {
      const now = Date.now();
      const caller = await resolveCaller(ctx, now);
      if (caller.state === "visitor" || caller.state === "unverified") throw refuseState(caller.state, "account");
      return def.handler({ ...ctx, now, caller }, args as ObjectType<A>);
    },
  });
}

/** For accounts.setDisplayName: an active Neighbor or active Admin, with or without a name. */
export function accountMutation<A extends PropertyValidators, R>(def: Def<A, WithAccount<MutationCtx>, R>): RegisteredMutation<"public", ObjectType<A>, Promise<R>> {
  return (mutation as any)({
    args: def.args,
    handler: async (ctx: any, args: any) => {
      const now = Date.now();
      const { state, account } = await resolveCaller(ctx, now);
      const ok = state === "needsDisplayName" || state === "activeNeighbor" || state === "activeAdmin";
      if (!ok || !account) throw refuseState(state, "account");
      return def.handler({ ...ctx, now, account, state }, args as ObjectType<A>);
    },
  });
}

// ---- Neighbors -----------------------------------------------------------------------------

type NeighborOpts = { blockedNeighborAllowed?: boolean };

function neighborGate(state: CallerState, opts: NeighborOpts) {
  if (state === "activeNeighbor") return;
  if (state === "blockedNeighbor" && opts.blockedNeighborAllowed) return;
  throw refuseState(state, "neighbor");
}

export function neighborQuery<A extends PropertyValidators, R>(
  def: Def<A, WithAccount<QueryCtx>, R> & NeighborOpts,
): RegisteredQuery<"public", ObjectType<A>, Promise<R>> {
  return (query as any)({
    args: def.args,
    handler: async (ctx: any, args: any) => {
      const now = Date.now();
      const { state, account } = await resolveCaller(ctx, now);
      neighborGate(state, def);
      return def.handler({ ...ctx, now, account: account!, state }, args as ObjectType<A>);
    },
  });
}

export function neighborMutation<A extends PropertyValidators, R>(
  def: Def<A, WithAccount<MutationCtx>, R> & NeighborOpts,
): RegisteredMutation<"public", ObjectType<A>, Promise<R>> {
  return (mutation as any)({
    args: def.args,
    handler: async (ctx: any, args: any) => {
      const now = Date.now();
      const { state, account } = await resolveCaller(ctx, now);
      neighborGate(state, def);
      return def.handler({ ...ctx, now, account: account!, state }, args as ObjectType<A>);
    },
  });
}

type ActionCaller = { state: CallerState; accountId: Id<"accounts"> | null };

export function neighborAction<A extends PropertyValidators, R>(
  def: Def<A, ActionCtx & { now: number; accountId: Id<"accounts"> }, R>,
): RegisteredAction<"public", ObjectType<A>, Promise<R>> {
  return (action as any)({
    args: def.args,
    handler: async (ctx: any, args: any) => {
      const now = Date.now();
      const caller: ActionCaller = await ctx.runQuery(internal.accounts.callerForAction, {});
      if (caller.state !== "activeNeighbor" || !caller.accountId) throw refuseState(caller.state, "neighbor");
      return def.handler({ ...ctx, now, accountId: caller.accountId }, args as ObjectType<A>);
    },
  });
}

// ---- Admins --------------------------------------------------------------------------------

export function adminQuery<A extends PropertyValidators, R>(def: Def<A, WithAccount<QueryCtx>, R>): RegisteredQuery<"public", ObjectType<A>, Promise<R>> {
  return (query as any)({
    args: def.args,
    handler: async (ctx: any, args: any) => {
      const now = Date.now();
      const { state, account } = await resolveCaller(ctx, now);
      if (state !== "activeAdmin") throw refuseState(state, "admin");
      return def.handler({ ...ctx, now, account: account!, state }, args as ObjectType<A>);
    },
  });
}

export function adminMutation<A extends PropertyValidators, R>(def: Def<A, WithAccount<MutationCtx>, R>): RegisteredMutation<"public", ObjectType<A>, Promise<R>> {
  return (mutation as any)({
    args: def.args,
    handler: async (ctx: any, args: any) => {
      const now = Date.now();
      const { state, account } = await resolveCaller(ctx, now);
      if (state !== "activeAdmin") throw refuseState(state, "admin");
      return def.handler({ ...ctx, now, account: account!, state }, args as ObjectType<A>);
    },
  });
}

// ---- Active Neighbors and active Admins (e.g. the board, BR-22) ----------------------------

export function memberQuery<A extends PropertyValidators, R>(def: Def<A, WithAccount<QueryCtx>, R>): RegisteredQuery<"public", ObjectType<A>, Promise<R>> {
  return (query as any)({
    args: def.args,
    handler: async (ctx: any, args: any) => {
      const now = Date.now();
      const { state, account } = await resolveCaller(ctx, now);
      if (state !== "activeNeighbor" && state !== "activeAdmin") throw refuseState(state, "member");
      return def.handler({ ...ctx, now, account: account!, state }, args as ObjectType<A>);
    },
  });
}

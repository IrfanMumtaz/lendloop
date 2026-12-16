// Uniqueness by index lookup before insert (patterns/db-schema-conventions.md §5).
// Convex mutations are serializable, so this is safe.
import type { MutationCtx } from "../_generated/server";
import type { Id } from "../_generated/dataModel";

export async function findRunByKey(ctx: Pick<MutationCtx, "db">, idempotencyKey: string) {
  return await ctx.db
    .query("automationRuns")
    .withIndex("by_idempotencyKey", (q) => q.eq("idempotencyKey", idempotencyKey))
    .unique();
}

export async function findLogByRun(ctx: Pick<MutationCtx, "db">, runId: Id<"automationRuns">) {
  return await ctx.db
    .query("loggedMockNotifications")
    .withIndex("by_runId", (q) => q.eq("runId", runId))
    .unique();
}

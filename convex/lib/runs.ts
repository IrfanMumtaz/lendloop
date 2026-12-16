// Creating and dispatching automation runs (patterns/error-handling.md §4,
// patterns/db-schema-conventions.md §6). A state change and the runs it causes are written
// in the same mutation.
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { internal } from "../_generated/api";
import { config } from "./config";
import { findRunByKey } from "./unique";

export type NotificationEvent = NonNullable<Doc<"automationRuns">["event"]>;

export type NotificationPayload = {
  recipient: { email: string; displayName: string };
  otherParty?: { displayName: string };
  listing?: { name: string };
  dateRange?: { start: string; end: string };
  reason?: string;
};

/** Starts one delivery attempt: status dispatched, schedules the dispatch and its timeout check. */
export async function startAttempt(ctx: MutationCtx, run: Doc<"automationRuns">, now: number, adminRetry = false) {
  const attempt = run.attempts + 1;
  await ctx.db.patch(run._id, {
    status: "dispatched",
    attempts: attempt,
    adminRetry: adminRetry || run.adminRetry,
    lastAttemptAt: now,
    nextAttemptAt: undefined,
    currentExecutionId: undefined,
  });
  await ctx.scheduler.runAfter(0, internal.automation.dispatch, { runId: run._id, attempt });
  await ctx.scheduler.runAfter(config.attemptTimeoutMs(), internal.automation.checkAttempt, {
    runId: run._id,
    attempt,
  });
}

/** Creates a request notification run (BR-34) and dispatches it, unless its key already exists. */
export async function notify(
  ctx: MutationCtx,
  now: number,
  input: {
    event: NotificationEvent;
    recipient: Doc<"accounts">;
    requestId?: Id<"borrowRequests">;
    loanId?: Id<"loans">;
    payload: Omit<NotificationPayload, "recipient">;
  },
) {
  const scope = input.loanId && input.event.startsWith("loan")
    ? `loan:${input.loanId}`
    : `request:${input.requestId}`;
  const idempotencyKey = `${scope}:${input.event}`;
  if (await findRunByKey(ctx, idempotencyKey)) return null;
  const payload: NotificationPayload = {
    recipient: { email: input.recipient.email, displayName: input.recipient.displayName ?? "" },
    ...input.payload,
  };
  const runId = await ctx.db.insert("automationRuns", {
    kind: "requestNotification",
    event: input.event,
    idempotencyKey,
    recipientId: input.recipient._id,
    requestId: input.requestId,
    loanId: input.loanId,
    payload,
    emailStatus: "pending",
    logStatus: "pending",
    status: "pending",
    attempts: 0,
    adminRetry: false,
    executionIds: [],
  });
  const run = (await ctx.db.get(runId))!;
  await startAttempt(ctx, run, now);
  return runId;
}

/** The parts of a run that are still missing (BR-42: a retry delivers only those). */
export function missingParts(run: Doc<"automationRuns">): ("email" | "log")[] {
  const parts: ("email" | "log")[] = [];
  if (run.emailStatus !== undefined && run.emailStatus !== "sent") parts.push("email");
  if (run.logStatus !== undefined && run.logStatus !== "written") parts.push("log");
  return parts;
}

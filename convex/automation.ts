// Automation runs: dispatch to n8n, attempts, retries, write-backs, the overdue fetch and the
// daily-run check (patterns/error-handling.md §4, patterns/api-conventions.md §3 to §5).
import { v } from "convex/values";
import { internalAction, internalMutation, internalQuery, type MutationCtx } from "./_generated/server";
import { internal } from "./_generated/api";
import type { Doc, Id } from "./_generated/dataModel";
import { config } from "./lib/config";
import { DISPATCH_REPLY_TIMEOUT_MS, MAX_ATTEMPTS } from "./lib/constants";
import { missingParts, startAttempt, type NotificationPayload } from "./lib/runs";
import { signBody } from "./lib/signing";
import { isValidDay, utcToday } from "./lib/time";
import { findLogByRun, findRunByKey } from "./lib/unique";

const short = (s: string) => (s.length > 300 ? s.slice(0, 297) + "…" : s);

// ---- Attempt outcomes ---------------------------------------------------------------------------

/** Counts a failed attempt: schedules the next automatic retry, or marks the run failed. */
async function failedAttempt(ctx: MutationCtx, run: Doc<"automationRuns">, error: string, now: number) {
  if (run.adminRetry || run.attempts >= MAX_ATTEMPTS) {
    await ctx.db.patch(run._id, { status: "failed", lastError: short(error), nextAttemptAt: undefined });
    return;
  }
  const delays = config.retryDelaysMs();
  const delay = delays[run.attempts - 1] ?? delays[delays.length - 1] ?? 60_000;
  const at = now + delay;
  await ctx.db.patch(run._id, { status: "retryScheduled", lastError: short(error), nextAttemptAt: at });
  await ctx.scheduler.runAt(at, internal.automation.retry, { runId: run._id, attempt: run.attempts });
}

async function completeIfDone(ctx: MutationCtx, runId: Id<"automationRuns">, now: number) {
  const run = (await ctx.db.get(runId))!;
  if (run.status !== "delivered" && missingParts(run).length === 0)
    await ctx.db.patch(runId, { status: "delivered", deliveredAt: now, nextAttemptAt: undefined });
}

export const retry = internalMutation({
  args: { runId: v.id("automationRuns"), attempt: v.number() },
  handler: async (ctx, { runId, attempt }) => {
    const run = await ctx.db.get(runId);
    // A late result may have delivered the run meanwhile: then this retry does nothing.
    if (!run || run.status !== "retryScheduled" || run.attempts !== attempt) return;
    await startAttempt(ctx, run, Date.now());
  },
});

export const checkAttempt = internalMutation({
  args: { runId: v.id("automationRuns"), attempt: v.number() },
  handler: async (ctx, { runId, attempt }) => {
    const run = await ctx.db.get(runId);
    if (!run || run.status !== "dispatched" || run.attempts !== attempt) return;
    const what = run.kind === "dailyOverdue" ? "No overdue fetch" : "No result from n8n";
    await failedAttempt(ctx, run, `${what} within ${config.attemptTimeoutMs() / 1000} seconds of dispatch`, Date.now());
  },
});

export const failAttempt = internalMutation({
  args: { runId: v.id("automationRuns"), attempt: v.number(), error: v.string() },
  handler: async (ctx, { runId, attempt, error }) => {
    const run = await ctx.db.get(runId);
    if (!run || run.status !== "dispatched" || run.attempts !== attempt) return;
    await failedAttempt(ctx, run, error, Date.now());
  },
});

export const attemptAccepted = internalMutation({
  args: { runId: v.id("automationRuns"), attempt: v.number(), executionId: v.string() },
  handler: async (ctx, { runId, attempt, executionId }) => {
    const run = await ctx.db.get(runId);
    if (!run || run.attempts !== attempt) return;
    await ctx.db.patch(runId, {
      currentExecutionId: executionId,
      executionIds: [...run.executionIds, executionId],
    });
  },
});

// ---- Dispatch (Convex -> n8n) ---------------------------------------------------------------

export const runForDispatch = internalQuery({
  args: { runId: v.id("automationRuns") },
  handler: async (ctx, { runId }) => await ctx.db.get(runId),
});

export function dispatchRequest(run: Doc<"automationRuns">): { path: string; body: Record<string, unknown> } {
  const payload = (run.payload ?? {}) as Partial<NotificationPayload>;
  switch (run.kind) {
    case "requestNotification":
      return {
        path: "/request-notification",
        body: { runId: run._id, event: run.event, deliver: missingParts(run), ...payload },
      };
    case "overdueReminder":
      return {
        path: "/overdue-reminder",
        body: { mode: "reminder", runId: run._id, event: "overdueReminder", deliver: missingParts(run), ...payload },
      };
    case "invitationEmail":
      return { path: "/invitation-email", body: { runId: run._id, deliver: ["email"], ...payload } };
    case "dailyOverdue":
      return { path: "/overdue-reminder", body: { mode: "dailyRun", runId: run._id, runDay: run.runDay } };
  }
}

export const dispatch = internalAction({
  args: { runId: v.id("automationRuns"), attempt: v.number() },
  handler: async (ctx, { runId, attempt }) => {
    const run = await ctx.runQuery(internal.automation.runForDispatch, { runId });
    if (!run || run.status !== "dispatched" || run.attempts !== attempt) return;
    const { path, body } = dispatchRequest(run);
    const raw = JSON.stringify(body);
    let error: string;
    try {
      const headers = await signBody(config.lendloopToN8nSecret(), raw, Math.floor(Date.now() / 1000));
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), DISPATCH_REPLY_TIMEOUT_MS);
      try {
        const res = await fetch(config.n8nWebhookBaseUrl() + path, {
          method: "POST",
          headers: { "Content-Type": "application/json", ...headers },
          body: raw,
          signal: controller.signal,
        });
        if (res.status === 202) {
          const reply = (await res.json().catch(() => ({}))) as { executionId?: unknown };
          if (reply.executionId !== undefined && reply.executionId !== null)
            await ctx.runMutation(internal.automation.attemptAccepted, {
              runId,
              attempt,
              executionId: String(reply.executionId),
            });
          return;
        }
        error = `n8n replied ${res.status} to ${path}`;
      } finally {
        clearTimeout(timer);
      }
    } catch (e) {
      const aborted = e instanceof Error && e.name === "AbortError";
      error = aborted ? `No reply from n8n within ${DISPATCH_REPLY_TIMEOUT_MS / 1000} seconds` : `Could not reach n8n: ${String(e)}`;
    }
    console.error("automation.dispatch failed", { runId, kind: run.kind, attempt, error });
    await ctx.runMutation(internal.automation.failAttempt, { runId, attempt, error });
  },
});

// ---- Results from n8n (called by the signed HTTP endpoints in http.ts) -----------------------

export const writeBack = internalMutation({
  args: {
    runId: v.string(),
    part: v.union(v.literal("email"), v.literal("log")),
    outcome: v.union(v.literal("sent"), v.literal("failed"), v.literal("written")),
    message: v.optional(v.string()),
    error: v.optional(v.string()),
    executionId: v.optional(v.string()),
  },
  handler: async (ctx, a): Promise<{ result: "recorded" | "duplicate" | "unknownRun" | "invalid" }> => {
    const now = Date.now();
    const runId = ctx.db.normalizeId("automationRuns", a.runId);
    const run = runId ? await ctx.db.get(runId) : null;
    if (!run) return { result: "unknownRun" };

    if (a.part === "log") {
      if (run.logStatus === undefined || a.outcome !== "written" || !a.message) return { result: "invalid" };
      if (await findLogByRun(ctx, run._id)) {
        if (run.logStatus !== "written") await ctx.db.patch(run._id, { logStatus: "written" });
        await completeIfDone(ctx, run._id, now);
        return { result: "duplicate" };
      }
      await ctx.db.insert("loggedMockNotifications", {
        runId: run._id,
        recipientId: run.recipientId!,
        event: run.event!,
        message: a.message.slice(0, 4000),
        sentAt: now,
        requestId: run.requestId,
        loanId: run.loanId,
      });
      await ctx.db.patch(run._id, { logStatus: "written" });
      await completeIfDone(ctx, run._id, now);
      return { result: "recorded" };
    }

    // part === "email"
    if (run.emailStatus === undefined || a.outcome === "written") return { result: "invalid" };
    if (run.emailStatus === "sent") return { result: "duplicate" };
    if (a.outcome === "sent") {
      await ctx.db.patch(run._id, { emailStatus: "sent" });
      await completeIfDone(ctx, run._id, now);
      return { result: "recorded" };
    }
    // Email failed: a failed attempt, if it belongs to the attempt in progress.
    const sameAttempt = !a.executionId || !run.currentExecutionId || a.executionId === run.currentExecutionId;
    await ctx.db.patch(run._id, { emailStatus: "failed" });
    if (run.status === "dispatched" && sameAttempt) {
      const fresh = (await ctx.db.get(run._id))!;
      await failedAttempt(ctx, fresh, `Email not sent: ${a.error ?? "SMTP error"}`, now);
    }
    return { result: "recorded" };
  },
});

export const reportFailure = internalMutation({
  args: { executionId: v.string(), workflow: v.string(), node: v.string(), error: v.string() },
  handler: async (ctx, a): Promise<{ result: "recorded" | "unknownExecution" }> => {
    const run = await ctx.db
      .query("automationRuns")
      .withIndex("by_executionId", (q) => q.eq("currentExecutionId", a.executionId))
      .first();
    if (!run) {
      console.error("automation.reportFailure: no run for execution", { executionId: a.executionId, workflow: a.workflow });
      return { result: "unknownExecution" };
    }
    if (run.status === "dispatched")
      await failedAttempt(ctx, run, `n8n ${a.workflow} failed at "${a.node}": ${a.error}`, Date.now());
    return { result: "recorded" };
  },
});

/**
 * The overdue fetch (flow 6, BR-37). Marks the run day's daily overdue run delivered, creates one
 * overdue reminder run for each loan overdue as of that day that has never had one, and returns
 * only what each reminder needs. Repeats return no reminder already returned (BR-40).
 */
export const overdueFetch = internalMutation({
  args: { runDay: v.string(), executionId: v.optional(v.string()) },
  handler: async (ctx, { runDay, executionId }) => {
    const now = Date.now();
    if (!isValidDay(runDay) || runDay > utcToday(now)) return { ok: false as const };

    const dailyKey = `daily:${runDay}`;
    const daily = await findRunByKey(ctx, dailyKey);
    if (!daily) {
      await ctx.db.insert("automationRuns", {
        kind: "dailyOverdue",
        idempotencyKey: dailyKey,
        runDay,
        status: "delivered",
        attempts: 1,
        adminRetry: false,
        lastAttemptAt: now,
        deliveredAt: now,
        executionIds: executionId ? [executionId] : [],
      });
    } else if (daily.status !== "delivered") {
      await ctx.db.patch(daily._id, { status: "delivered", deliveredAt: now, nextAttemptAt: undefined });
    }

    const overdue = await ctx.db
      .query("loans")
      .withIndex("by_status_endDate", (q) => q.eq("status", "active").lt("endDate", runDay))
      .collect();
    const reminders: Record<string, unknown>[] = [];
    for (const loan of overdue) {
      const key = `overdue:${loan._id}`;
      if (await findRunByKey(ctx, key)) continue; // one reminder per loan, ever
      const borrower = await ctx.db.get(loan.borrowerId);
      const lender = await ctx.db.get(loan.lenderId);
      const listing = await ctx.db.get(loan.listingId);
      if (!borrower) continue;
      const payload: NotificationPayload = {
        recipient: { email: borrower.email, displayName: borrower.displayName ?? "" },
        otherParty: { displayName: lender?.displayName ?? "" },
        listing: { name: listing?.name ?? "" },
        dateRange: { start: loan.startDate, end: loan.endDate },
      };
      const runId = await ctx.db.insert("automationRuns", {
        kind: "overdueReminder",
        event: "overdueReminder",
        idempotencyKey: key,
        recipientId: borrower._id,
        loanId: loan._id,
        requestId: loan.requestId,
        payload,
        emailStatus: "pending",
        logStatus: "pending",
        status: "dispatched",
        attempts: 1,
        adminRetry: false,
        lastAttemptAt: now,
        currentExecutionId: executionId,
        executionIds: executionId ? [executionId] : [],
      });
      await ctx.scheduler.runAfter(config.attemptTimeoutMs(), internal.automation.checkAttempt, { runId, attempt: 1 });
      reminders.push({ runId, event: "overdueReminder", deliver: ["email", "log"], ...payload });
    }
    return { ok: true as const, runDay, reminders };
  },
});

/** Cron at 15:00 UTC: a daily overdue run with no fetch yet is a failed run (BR-37, BR-41). */
export const checkDailyRun = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const runDay = utcToday(now);
    const key = `daily:${runDay}`;
    if (await findRunByKey(ctx, key)) return;
    const runId = await ctx.db.insert("automationRuns", {
      kind: "dailyOverdue",
      idempotencyKey: key,
      runDay,
      status: "dispatched",
      attempts: 1,
      adminRetry: false,
      lastAttemptAt: now,
      executionIds: [],
    });
    await failedAttempt(ctx, (await ctx.db.get(runId))!, "No overdue fetch by 15:00 UTC", now);
  },
});

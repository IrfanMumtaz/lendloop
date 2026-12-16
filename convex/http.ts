// Signed HTTP endpoints for n8n (patterns/api-conventions.md §3, §4). Each verifies the
// signature on the raw body before touching any data; replies are not signed (BR-38).
import { httpRouter } from "convex/server";
import { httpAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { config } from "./lib/config";
import { verifySignature } from "./lib/signing";

const json = (status: number, body: unknown) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

/** Reads and verifies a signed call. Returns the parsed body, or a Response to send back. */
async function signedBody(req: Request): Promise<Record<string, unknown> | Response> {
  const raw = await req.text();
  const ok = await verifySignature(
    config.n8nToLendloopSecret(),
    raw,
    req.headers.get("X-LendLoop-Timestamp"),
    req.headers.get("X-LendLoop-Signature"),
    Date.now(),
  );
  if (!ok) return new Response(null, { status: 401 });
  try {
    const body = JSON.parse(raw) as unknown;
    if (typeof body !== "object" || body === null || Array.isArray(body)) return json(400, { error: "Body must be a JSON object" });
    return body as Record<string, unknown>;
  } catch {
    return json(400, { error: "Body is not valid JSON" });
  }
}

const str = (x: unknown): x is string => typeof x === "string" && x.length > 0;
const optStr = (x: unknown) => (x === undefined || x === null ? undefined : String(x));

const http = httpRouter();

http.route({
  path: "/automation/overdue-fetch",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const body = await signedBody(req);
    if (body instanceof Response) return body;
    if (!str(body.runDay)) return json(400, { error: "runDay is required" });
    const result = await ctx.runMutation(internal.automation.overdueFetch, {
      runDay: body.runDay,
      executionId: optStr(body.executionId),
    });
    if (!result.ok) return json(400, { error: "runDay must be a day no later than today (UTC)" });
    return json(200, { runDay: result.runDay, reminders: result.reminders });
  }),
});

http.route({
  path: "/automation/write-back",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const body = await signedBody(req);
    if (body instanceof Response) return body;
    const { runId, part, outcome } = body;
    if (!str(runId) || (part !== "email" && part !== "log") || (outcome !== "sent" && outcome !== "failed" && outcome !== "written"))
      return json(400, { error: "runId, part and outcome are required" });
    const { result } = await ctx.runMutation(internal.automation.writeBack, {
      runId,
      part,
      outcome,
      message: optStr(body.message),
      error: optStr(body.error),
      executionId: optStr(body.executionId),
    });
    if (result === "unknownRun") return json(404, { error: "Unknown runId" });
    if (result === "invalid") return json(400, { error: "That part or outcome doesn't fit this run" });
    return json(200, { result });
  }),
});

http.route({
  path: "/automation/failure",
  method: "POST",
  handler: httpAction(async (ctx, req) => {
    const body = await signedBody(req);
    if (body instanceof Response) return body;
    if (!str(body.executionId)) return json(400, { error: "executionId is required" });
    const { result } = await ctx.runMutation(internal.automation.reportFailure, {
      executionId: body.executionId,
      workflow: optStr(body.workflow) ?? "unknown",
      node: optStr(body.node) ?? "unknown",
      error: (optStr(body.error) ?? "unknown error").slice(0, 300),
    });
    return json(200, { result });
  }),
});

export default http;

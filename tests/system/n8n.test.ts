// System tests: the running stack (n8n, Mailpit, Convex). Run with `npm run test:sys` inside the
// web container, after n8n-setup. Uses only signed calls, as Convex does (BR-38).
import { describe, expect, it } from "vitest";
import { signBody } from "../../convex/lib/signing";

const N8N = process.env.N8N_TEST_BASE_URL ?? "http://n8n:5678/webhook";
const MAILPIT = process.env.MAILPIT_API_URL ?? "http://mailpit:8025";
const CONVEX = process.env.CONVEX_TEST_HTTP_URL ?? "http://convex-backend:3211";
const toN8n = process.env.LENDLOOP_TO_N8N_SECRET ?? "";

async function post(url: string, body: unknown, secret: string) {
  const raw = JSON.stringify(body);
  const headers = await signBody(secret, raw, Math.floor(Date.now() / 1000));
  return fetch(url, { method: "POST", headers: { "Content-Type": "application/json", ...headers }, body: raw });
}

async function waitForMail(to: string, timeoutMs = 20_000) {
  const until = Date.now() + timeoutMs;
  while (Date.now() < until) {
    const res = await fetch(`${MAILPIT}/api/v1/search?query=${encodeURIComponent(`to:${to}`)}`);
    const json = (await res.json()) as { messages: { Subject: string }[] };
    if (json.messages.length > 0) return json.messages;
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`No email to ${to} within ${timeoutMs} ms`);
}

describe("n8n workflows", () => {
  it("SYS-01 n8n refuses an unsigned or wrongly signed call with 401 (BR-38)", async () => {
    const body = { runId: "x", event: "requestCreated", deliver: [] };
    expect((await post(`${N8N}/request-notification`, body, "wrong-secret")).status).toBe(401);
  });

  it("SYS-02 a signed request notification replies 202 with an execution id and emails the recipient", async () => {
    const to = `sys02-${Date.now()}@example.com`;
    const res = await post(
      `${N8N}/request-notification`,
      {
        runId: "unknown-run",
        event: "requestCreated",
        deliver: ["email"],
        recipient: { email: to, displayName: "Sam" },
        otherParty: { displayName: "Priya" },
        listing: { name: "Cordless drill" },
        dateRange: { start: "2026-12-12", end: "2026-12-15" },
      },
      toN8n,
    );
    expect(res.status).toBe(202);
    expect(((await res.json()) as { executionId?: string }).executionId).toBeTruthy();
    const [mail] = await waitForMail(to);
    expect(mail!.Subject).toBe("New borrow request for Cordless drill");
  });

  it("SYS-03 Convex refuses a write-back that isn't signed with n8n's secret (BR-38)", async () => {
    const res = await post(`${CONVEX}/automation/write-back`, { runId: "x", part: "log", outcome: "written" }, "wrong");
    expect(res.status).toBe(401);
  });
});

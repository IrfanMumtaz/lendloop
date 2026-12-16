// Signed-in helpers: reset the Convex fixture and sign in as one of the E2E users.
import { clerk } from "@clerk/testing/playwright";
import type { Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { CLERK_IDS_FILE, E2E_USERS, type E2ERole } from "./users";

export const signedInAvailable = () => existsSync(CLERK_IDS_FILE);

/** Resets the E2E accounts, listings and loans (convex/testing.ts resetE2E). Returns UTC today. */
export function resetFixture(opts: { empty?: boolean } = {}): { today: string } {
  const ids = JSON.parse(readFileSync(CLERK_IDS_FILE, "utf8")) as Record<E2ERole, string>;
  const arg = (r: E2ERole) => ({ email: E2E_USERS[r].email, displayName: E2E_USERS[r].displayName, clerkUserId: ids[r] });
  const out = execFileSync(
    "npx",
    ["convex", "run", "testing:resetE2E", JSON.stringify({ lender: arg("lender"), borrower: arg("borrower"), admin: arg("admin"), ...opts })],
    { encoding: "utf8" },
  );
  return JSON.parse(out.slice(out.indexOf("{")));
}

/** Signs in through Clerk with a sign-in token, then opens `path`. */
export async function signInAs(page: Page, role: E2ERole, path: string) {
  await page.goto("/");
  await clerk.signIn({ page, emailAddress: E2E_USERS[role].email });
  await page.goto(path);
}

/** The UTC day `n` days after `today` (YYYY-MM-DD). */
export const dayFrom = (today: string, n: number) =>
  new Date(Date.parse(`${today}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

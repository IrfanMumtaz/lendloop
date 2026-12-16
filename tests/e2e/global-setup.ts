// Runs once before every E2E run: gets a Clerk testing token (so bot protection lets the browser
// through) and makes sure the three Clerk test users exist. Needs CLERK_SECRET_KEY and
// NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY from the env file; without them only the signed-out specs run.
import { createClerkClient } from "@clerk/backend";
import { clerkSetup } from "@clerk/testing/playwright";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { dirname } from "node:path";
import { CLERK_IDS_FILE, E2E_USERS } from "./support/users";

export default async function globalSetup() {
  rmSync(CLERK_IDS_FILE, { force: true });
  const secretKey = process.env.CLERK_SECRET_KEY;
  if (!secretKey || !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY) {
    console.warn("Clerk keys not set: signed-in E2E specs will be skipped.");
    return;
  }
  if (!secretKey.startsWith("sk_test_")) throw new Error("E2E runs only against a Clerk development instance (sk_test_ key).");
  await clerkSetup();
  const clerk = createClerkClient({ secretKey });
  const ids: Record<string, string> = {};
  for (const [role, u] of Object.entries(E2E_USERS)) {
    const found = await clerk.users.getUserList({ emailAddress: [u.email] });
    const user =
      found.data[0] ??
      (await clerk.users.createUser({ emailAddress: [u.email], skipPasswordRequirement: true, firstName: u.displayName }));
    ids[role] = user.id;
  }
  mkdirSync(dirname(CLERK_IDS_FILE), { recursive: true });
  writeFileSync(CLERK_IDS_FILE, JSON.stringify(ids));
}

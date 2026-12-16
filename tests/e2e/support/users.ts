// The three Clerk test users the signed-in specs sign in as. "+clerk_test" addresses are Clerk's
// test emails: Clerk never delivers mail to them.
export const E2E_USERS = {
  lender: { email: "e2e-lender+clerk_test@example.com", displayName: "E2E Lena" },
  borrower: { email: "e2e-borrower+clerk_test@example.com", displayName: "E2E Bo" },
  admin: { email: "e2e-admin+clerk_test@example.com", displayName: "E2E Ada" },
} as const;
export type E2ERole = keyof typeof E2E_USERS;

/** Where global setup leaves the Clerk user IDs for the specs. */
export const CLERK_IDS_FILE = "test-results/.e2e-clerk-users.json";

import { expect, test } from "@playwright/test";
import { resetFixture, signedInAvailable, signInAs } from "./support/fixture";

test.describe.configure({ mode: "serial" });
test.skip(() => !signedInAvailable(), "Clerk keys not set");

test.beforeAll(() => {
  resetFixture();
});

test("E2E-08 an Admin sees every loan and filters to overdue ones", async ({ page }) => {
  await signInAs(page, "admin", "/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Admin" })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Loans" })).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Overdue", exact: true }).click();
  const rows = page.locator("table.data tbody tr");
  await expect(rows.filter({ hasText: "E2E Saw" })).toContainText(/Overdue · 2 days/);
  await expect(rows.filter({ hasText: "E2E Drill" })).toHaveCount(0);
});

test("E2E-09 an Admin marks a Neighbor as a Trusted Lender", async ({ page }) => {
  await signInAs(page, "admin", "/admin?section=neighbors");
  const row = page.locator("table.data tbody tr").filter({ hasText: "e2e-lender+clerk_test@example.com" });
  // The checkbox follows the server, so click it and wait for the saved state.
  await row.getByRole("checkbox").click();
  await expect(page.getByText("E2E Lena is now a Trusted Lender.")).toBeVisible();
  await expect(row.getByRole("checkbox")).toBeChecked();
  await expect(row).toContainText("Trusted");
});

test("E2E-10 a Neighbor opening Admin is told the page is for Admins", async ({ page }) => {
  await signInAs(page, "borrower", "/admin");
  await expect(page.getByRole("heading", { name: "This page is for Admins" })).toBeVisible();
});

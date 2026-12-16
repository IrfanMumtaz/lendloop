import { expect, test } from "@playwright/test";
import { dayFrom, resetFixture, signedInAvailable, signInAs } from "./support/fixture";

test.describe.configure({ mode: "serial" });
test.skip(() => !signedInAvailable(), "Clerk keys not set");

let today = "";
test.beforeAll(() => {
  today = resetFixture().today;
});

test("E2E-03 a borrower finds a tool on the board and sends a borrow request", async ({ page }) => {
  await signInAs(page, "borrower", "/board");
  await expect(page.getByRole("heading", { level: 1, name: "Board" })).toBeVisible();
  await page.getByRole("link", { name: /E2E Ladder/ }).click();
  await expect(page.getByRole("heading", { name: "Request to borrow" })).toBeVisible();
  await page.getByLabel("From", { exact: true }).fill(dayFrom(today, 2));
  await page.getByLabel("To", { exact: true }).fill(dayFrom(today, 4));
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page).toHaveURL(/\/requests\?tab=mine/);
  await expect(page.getByText("Request sent to E2E Lena")).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "E2E Ladder" })).toContainText("Pending");
});

test("E2E-04 a request with no dates is stopped with field errors before it is sent", async ({ page }) => {
  await signInAs(page, "borrower", "/board");
  await page.getByRole("link", { name: /E2E Ladder/ }).click();
  await page.getByRole("button", { name: "Send request" }).click();
  await expect(page.getByText("Pick the first day you need it.")).toBeVisible();
  await expect(page).toHaveURL(/\/listings\//);
});

test("E2E-05 the lender approves the request and the loan appears on Loans", async ({ page }) => {
  await signInAs(page, "lender", "/requests");
  const row = page.getByRole("listitem").filter({ hasText: "E2E Ladder" });
  await row.getByRole("button", { name: "Approve" }).click();
  await expect(page.getByText("Approved. We've emailed E2E Bo.")).toBeVisible();
  await page.goto("/loans");
  await expect(page.getByRole("listitem").filter({ hasText: "E2E Ladder" })).toContainText("Active");
});

test("E2E-06 the lender sees the overdue loan with its day count", async ({ page }) => {
  await signInAs(page, "lender", "/loans");
  const saw = page.getByRole("listitem").filter({ hasText: "E2E Saw" });
  await expect(saw).toContainText(/Overdue · 2 days/);
  await expect(saw).toContainText("E2E Bo");
});

test("E2E-07 the lender marks a started loan returned", async ({ page }) => {
  await signInAs(page, "lender", "/loans");
  const drill = page.getByRole("listitem").filter({ hasText: "E2E Drill" });
  await drill.getByRole("button", { name: "Mark returned" }).click();
  await expect(page.getByText("Marked returned. We've emailed E2E Bo.")).toBeVisible();
  await expect(drill).toContainText("Returned");
});

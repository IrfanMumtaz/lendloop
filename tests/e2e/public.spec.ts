import { expect, test } from "@playwright/test";

test("E2E-01 a visitor sees the public page with no owner details and a way to sign in (BR-6)", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("Borrow tools from your neighbors");
  await expect(page.getByRole("link", { name: "Sign in to lend or borrow" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "On the board" })).toBeVisible();
  await expect(page.getByText(/Lent by|Trusted/)).toHaveCount(0);
});

test("E2E-02 a signed-out visitor opening a signed-in page is sent to sign-in (BR-3)", async ({ page }) => {
  await page.goto("/loans");
  await expect(page).toHaveURL(/\/sign-in/);
});

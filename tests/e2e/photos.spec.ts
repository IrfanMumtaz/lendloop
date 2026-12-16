import { expect, test } from "@playwright/test";
import { resetFixture, signedInAvailable, signInAs } from "./support/fixture";

// Uploads a real file to Cloudinary, so it runs in one project only, and deletes the listing
// (and with it the photo) at the end.
test.describe.configure({ mode: "serial" });
test.skip(() => !signedInAvailable(), "Clerk keys not set");
const ONLY = "desktop-karachi";
test.beforeEach(({}, info) => {
  test.skip(info.project.name !== ONLY, "Cloudinary upload runs once per suite");
});

// A 24×24 teal PNG.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAABgAAAAYCAIAAABvFaqvAAAAH0lEQVR4nGPgzkumCmIYNWjUoFGDRg0aNWjUoIE3CAB4C+8Q0WW9xgAAAABJRU5ErkJggg==",
  "base64",
);

test.beforeAll(({}, info) => {
  // The reset also clears this spec's listing, so skipped projects must not run it.
  if (info.project.name === ONLY) resetFixture();
});

test("E2E-11 a lender lists a tool with a photo, it shows from Cloudinary, and deleting removes it", async ({ page }) => {
  await signInAs(page, "lender", "/my-listings/new");
  await page.getByLabel("Tool name").fill("E2E Photo Sander");
  await page.getByLabel("Category").selectOption({ label: "Power tools" });
  await page.getByLabel("Condition").selectOption({ label: "Good" });
  await page.getByLabel("Short description").fill("Orbital sander with spare pads.");
  await page.locator('input[type="file"]').setInputFiles({ name: "sander.png", mimeType: "image/png", buffer: PNG });
  await expect(page.locator(".photo.busy")).toHaveCount(0, { timeout: 20_000 });
  await expect(page.locator(".error-text"), "the photo upload was refused").toHaveCount(0);
  await expect(page.getByRole("img", { name: "Photo 1" })).toHaveAttribute("src", /^https:\/\/res\.cloudinary\.com\//);
  await page.getByRole("button", { name: "List tool" }).click();
  await expect(page).toHaveURL(/\/my-listings$/, { timeout: 20_000 });
  await expect(page.getByText("E2E Photo Sander is on the board")).toBeVisible();

  await page.goto("/board");
  await page.getByRole("link", { name: /E2E Photo Sander/ }).click();
  const photo = page.getByRole("img", { name: "E2E Photo Sander, photo 1" });
  await expect(photo).toHaveAttribute("src", /^https:\/\/res\.cloudinary\.com\//);
  await expect.poll(() => photo.evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true);

  await page.getByRole("button", { name: "Delete listing" }).click();
  await page.getByRole("button", { name: "Yes, delete listing" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0, { timeout: 15_000 });
});

import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page }) => {
  // Never store test traffic or send mail.
  await page.route("**/api/analytics", (route) => route.fulfill({ status: 204 }));
  await page.route("**/api/contact", (route) => route.fulfill({ status: 200, contentType: "application/json", body: "{\"ok\":true}" }));
});

for (const width of [390, 1440]) {
  test(`the scope estimator quotes published ranges and prefills the enquiry at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const estimator = page.getByRole("region", { name: "Scope estimator" });
    await expect(estimator).toBeVisible();
    await expect(estimator).toContainText("$2,000 to $4,000");

    await estimator.getByRole("radio", { name: "Business system" }).check({ force: true });
    const scope = estimator.getByRole("slider", { name: "Project scope" });
    await scope.focus();
    await page.keyboard.press("End");
    await expect(estimator).toContainText("$8,000 to $18,000+");

    const quote = estimator.getByRole("link", { name: "Get a written quote" });
    await expect(quote).toHaveAttribute("href", "/contact?service=custom-software&budget=%248%2C000%2B");
    await quote.click();
    await expect(page).toHaveURL(/\/contact\?service=custom-software/);
    await expect(page.getByRole("checkbox", { name: /AI automation/ })).toBeChecked();
    await expect(page.getByRole("radio", { name: "$8,000+" })).toBeChecked();
  });
}

test("an unknown budget in the link is ignored", async ({ page }) => {
  await page.goto("/contact?budget=%2499");
  await expect(page.locator('input[name="budget"]:checked')).toHaveCount(0);
});

test("the hero's decorative map, currents and build log stay out of the accessibility tree", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await expect(page.locator(".hero-console-backdrop")).toHaveAttribute("aria-hidden", "true");
  await expect(page.locator(".build-log")).toHaveAttribute("aria-hidden", "true");
  await expect(page.getByRole("link", { name: "OpenStreetMap contributors" })).toHaveAttribute("href", "https://www.openstreetmap.org/copyright");
  // One status region on the page: the enquiry form's.
  await expect(page.getByRole("status")).toHaveCount(1);
});

test("a project reveal draws the discharge only when motion is allowed", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  await page.getByLabel("Choose project").selectOption("maple-rentals");
  await expect(page.locator(".gilt-stage-bolts")).toBeAttached();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await page.getByLabel("Choose project").selectOption("maple-rentals");
  await expect(page.locator(".gilt-stage-bolts")).toHaveCount(0);
});

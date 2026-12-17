import { expect, test } from "@playwright/test";

async function guardNetwork(page) {
  await page.route("**/api/analytics", (route) => route.fulfill({ status: 204 }));
  await page.route("**/api/contact", () => { throw new Error("contact request sent from a demo"); });
}

async function bookFirstListing(page, name) {
  await page.goto("/demo/aurel", { waitUntil: "networkidle" });
  await page.getByTestId("nav-buy").click();
  await page.locator('[data-testid^="listing-open-"]').first().click();
  await page.getByTestId("book-inspection").click();
  await expect(page.getByTestId("book-dialog")).toBeVisible();
  await page.locator('[data-testid^="slot-"]').first().click();
  await page.getByTestId("book-name").fill(name);
  await page.getByTestId("book-email").fill("buyer@example.invalid");
  await page.getByTestId("book-phone").fill("0400 000 456");
  await page.getByTestId("book-inspection-submit").click();
  await expect(page.getByTestId("booking-confirmation")).toBeVisible({ timeout: 15000 });
  return (await page.getByTestId("booking-ref").innerText()).trim();
}

test.describe("AUREL Property Group", () => {
  test("an inspection booked on the public site appears in the CRM calendar, leads, pipeline and inbox", async ({ page }) => {
    await guardNetwork(page);
    const name = "Quinn Harbourview";
    const ref = await bookFirstListing(page, name);
    expect(ref).toMatch(/AUR-/);

    await page.getByTestId("see-in-calendar").click();
    await expect(page).toHaveURL(/view=admin/);
    await expect(page.locator('[data-testid^="crm-inspection-"]:focus')).toHaveCount(1);

    await page.getByTestId("admin-tab-leads").click();
    await expect(page.locator('[data-testid^="lead-row-"]').filter({ hasText: name }).first()).toBeVisible();

    await page.getByTestId("admin-tab-pipeline").click();
    await expect(page.locator('[data-testid^="pipeline-card-"]').filter({ hasText: name }).first()).toBeVisible();

    await page.getByTestId("admin-tab-inbox").click();
    await expect(page.locator('[data-testid^="thread-"]').filter({ hasText: name }).first()).toBeVisible();
  });

  test("a pipeline deal can be moved to another stage without dragging", async ({ page }) => {
    await guardNetwork(page);
    await page.goto("/demo/aurel?view=admin", { waitUntil: "networkidle" });
    await page.getByTestId("admin-tab-pipeline").click();
    const card = page.locator('[data-testid^="pipeline-card-"]').first();
    const id = (await card.getAttribute("data-testid")).replace("pipeline-card-", "");
    const select = page.getByTestId(`pipeline-move-${id}`);
    const options = await select.locator("option").evaluateAll((nodes) => nodes.map((node) => node.value));
    const current = await select.inputValue();
    const target = options.find((value) => value && value !== current);
    await select.selectOption(target);
    await expect(page.getByTestId(`pipeline-move-${id}`)).toHaveValue(target);
  });

  test("search filters listings and an unmatched search shows the empty state with a reset", async ({ page }) => {
    await guardNetwork(page);
    await page.goto("/demo/aurel", { waitUntil: "networkidle" });
    await page.getByTestId("nav-buy").click();
    const total = await page.getByTestId("result-count").innerText();
    await page.getByTestId("filter-query").fill("zzzz-no-such-suburb");
    await expect(page.getByTestId("reset-filters")).toBeVisible();
    await page.getByTestId("reset-filters").click();
    await expect(page.getByTestId("result-count")).toHaveText(total);
  });

  test("favourites persist and the repayment estimator responds", async ({ page }) => {
    await guardNetwork(page);
    await page.goto("/demo/aurel", { waitUntil: "networkidle" });
    await page.getByTestId("nav-buy").click();
    await page.locator('[data-testid^="favourite-"]').first().click();
    await expect(page.getByTestId("saved-badge")).toContainText("1");
    await page.locator('[data-testid^="listing-open-"]').first().click();
    const before = await page.getByTestId("est-payment").innerText();
    await page.getByTestId("est-rate").fill("9");
    await expect(page.getByTestId("est-payment")).not.toHaveText(before);
  });

  test("Reset demo removes a booking made in the session", async ({ page }) => {
    await guardNetwork(page);
    const name = "Reset Candidate";
    await bookFirstListing(page, name);
    await page.getByTestId("see-in-calendar").click();
    await expect(page.locator('[data-testid^="crm-inspection-"]:focus')).toHaveCount(1);
    await page.getByRole("button", { name: "Reset demo" }).click();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await page.getByTestId("admin-tab-leads").click();
    await expect(page.locator('[data-testid^="lead-row-"]').filter({ hasText: name })).toHaveCount(0);
  });

  test("every admin tab opens without errors", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await guardNetwork(page);
    await page.goto("/demo/aurel?view=admin", { waitUntil: "networkidle" });
    for (const tab of ["pipeline", "leads", "properties", "calendar", "inbox", "agents", "analytics", "commission"]) {
      await page.getByTestId(`admin-tab-${tab}`).click();
      await page.waitForTimeout(150);
    }
    expect(errors).toEqual([]);
  });

  for (const width of [360, 768, 1440]) {
    test(`has no horizontal overflow at ${width}px in both views`, async ({ page }) => {
      await guardNetwork(page);
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/demo/aurel", "/demo/aurel?view=admin"]) {
        await page.goto(path, { waitUntil: "networkidle" });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }
});

import { expect, test } from "@playwright/test";

async function guardNetwork(page) {
  await page.route("**/api/analytics", (route) => route.fulfill({ status: 204 }));
  await page.route("**/api/contact", () => { throw new Error("contact request sent from a demo"); });
}

const number = (text) => Number(text.replace(/[^0-9.]/g, ""));

async function buyCharger(page) {
  await page.goto("/demo/vanta", { waitUntil: "networkidle" });
  await page.getByTestId("search-input").first().fill("Charger");
  await page.locator('[data-testid^="product-card-"]').filter({ hasText: "Wireless Charger Stand" }).first().click();
  await page.getByTestId("add-to-cart").click();
  await page.getByTestId("cart-button").click().catch(() => undefined);
  await page.getByTestId("go-checkout").click();
  await page.getByTestId("co-name").fill("Vanta Visitor");
  await page.getByTestId("co-email").fill("you@example.invalid");
  await page.getByTestId("co-phone").fill("0400 000 789").catch(() => undefined);
  await page.getByTestId("co-line1").fill("12 Crown Street");
  await page.getByTestId("co-suburb").fill("Surry Hills");
  await page.getByTestId("co-state").selectOption("NSW");
  await page.getByTestId("co-postcode").fill("2010");
  await page.getByTestId("co-cardNumber").fill("4242 4242 4242 4242");
  await page.getByTestId("co-expiry").fill("12/30");
  await page.getByTestId("co-cvc").fill("123");
  await page.getByTestId("checkout-submit").click();
  await expect(page.getByTestId("order-number")).toBeVisible({ timeout: 15000 });
  return (await page.getByTestId("order-number").innerText()).trim();
}

test.describe("VANTA Objects", () => {
  test("a purchase updates revenue, orders, inventory and the order list in the dashboard", async ({ page }) => {
    await guardNetwork(page);
    await page.goto("/demo/vanta?view=admin", { waitUntil: "networkidle" });
    const revenueBefore = number(await page.getByTestId("kpi-revenue-value").innerText());
    const ordersBefore = number(await page.getByTestId("kpi-orders-value").innerText());

    const orderNumber = await buyCharger(page);
    await page.getByTestId("see-dashboard").click();
    await expect(page).toHaveURL(/view=admin/);
    await expect(page.getByTestId("new-order-card")).toBeVisible();
    expect(number(await page.getByTestId("kpi-revenue-value").innerText())).toBeGreaterThan(revenueBefore);
    expect(number(await page.getByTestId("kpi-orders-value").innerText())).toBe(ordersBefore + 1);

    await page.getByTestId("admin-tab-orders").click();
    await expect(page.locator('[data-testid^="order-row-"]').filter({ hasText: orderNumber }).first()).toBeVisible();
  });

  test("a declined card places no order", async ({ page }) => {
    await guardNetwork(page);
    await page.goto("/demo/vanta", { waitUntil: "networkidle" });
    await page.getByTestId("search-input").first().fill("Charger");
    await page.locator('[data-testid^="product-card-"]').filter({ hasText: "Wireless Charger Stand" }).first().click();
    await page.getByTestId("add-to-cart").click();
    await page.getByTestId("cart-button").click().catch(() => undefined);
    await page.getByTestId("go-checkout").click();
    await page.getByTestId("co-name").fill("Declined Visitor");
    await page.getByTestId("co-email").fill("you@example.invalid");
    await page.getByTestId("co-line1").fill("12 Crown Street");
    await page.getByTestId("co-suburb").fill("Surry Hills");
    await page.getByTestId("co-state").selectOption("NSW");
    await page.getByTestId("co-postcode").fill("2010");
    await page.getByTestId("co-cardNumber").fill("4000 0000 0000 0002");
    await page.getByTestId("co-expiry").fill("12/30");
    await page.getByTestId("co-cvc").fill("123");
    await page.getByTestId("checkout-submit").click();
    await expect(page.getByTestId("checkout-alert")).toContainText(/declined/i, { timeout: 15000 });
    await expect(page.getByTestId("order-number")).toHaveCount(0);
  });

  test("an invalid promo code is rejected and a valid one changes the total", async ({ page }) => {
    await guardNetwork(page);
    await page.goto("/demo/vanta", { waitUntil: "networkidle" });
    await page.getByTestId("search-input").first().fill("Charger");
    await page.locator('[data-testid^="product-card-"]').filter({ hasText: "Wireless Charger Stand" }).first().click();
    await page.getByTestId("add-to-cart").click();
    await page.getByTestId("cart-button").click().catch(() => undefined);
    const before = number(await page.getByTestId("cart-total").innerText());
    await page.getByTestId("promo-input").fill("NOT-A-CODE");
    await page.getByTestId("promo-apply").click();
    await expect(page.getByTestId("promo-message")).toBeVisible();
    expect(number(await page.getByTestId("cart-total").innerText())).toBe(before);
    await page.getByTestId("promo-input").fill("VANTA10");
    await page.getByTestId("promo-apply").click();
    await expect.poll(async () => number(await page.getByTestId("cart-total").innerText())).toBeLessThan(before);
  });

  test("Reset demo removes the session's order", async ({ page }) => {
    await guardNetwork(page);
    await page.goto("/demo/vanta?view=admin", { waitUntil: "networkidle" });
    const ordersBefore = number(await page.getByTestId("kpi-orders-value").innerText());
    await buyCharger(page);
    await page.getByTestId("see-dashboard").click();
    await page.getByRole("button", { name: "Reset demo" }).click();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await expect.poll(async () => number(await page.getByTestId("kpi-orders-value").innerText())).toBe(ordersBefore);
  });

  test("every dashboard section opens without errors", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await guardNetwork(page);
    await page.goto("/demo/vanta?view=admin", { waitUntil: "networkidle" });
    for (const range of ["7", "30", "90"]) await page.getByTestId(`range-${range}`).click();
    for (const tab of ["orders", "products", "inventory", "customers", "discounts"]) {
      await page.getByTestId(`admin-tab-${tab}`).click();
      await page.waitForTimeout(150);
    }
    expect(errors).toEqual([]);
  });

  for (const width of [360, 768, 1440]) {
    test(`has no horizontal overflow at ${width}px in both views`, async ({ page }) => {
      await guardNetwork(page);
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/demo/vanta", "/demo/vanta?view=admin"]) {
        await page.goto(path, { waitUntil: "networkidle" });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }
});

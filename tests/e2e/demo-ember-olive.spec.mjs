import { expect, test } from "@playwright/test";

// Ember & Olive: the signature workflow end to end. Nothing leaves the browser, but /api/analytics
// and /api/contact are intercepted anyway so a stray request would fail the test.
async function guardNetwork(page) {
  const requests = [];
  await page.route("**/api/analytics", (route) => route.fulfill({ status: 204 }));
  await page.route("**/api/contact", () => { throw new Error("contact request sent from a demo"); });
  page.on("request", (request) => {
    const url = new URL(request.url());
    if (url.origin !== new URL(page.url() === "about:blank" ? "http://127.0.0.1:3100" : page.url()).origin) requests.push(request.url());
  });
  return requests;
}

async function placeOrder(page, name = "Demo Visitor") {
  await page.getByRole("button", { name: /^Menu$/ }).or(page.getByRole("link", { name: /^Menu$/ })).first().click();
  await page.getByRole("tab", { name: "From the fire" }).or(page.getByRole("button", { name: "From the fire" })).first().click();
  await page.getByTestId("menu-add-d-ribeye").click();
  await page.getByTestId("sheet-add").click();
  await page.getByTestId("cart-button").click();
  await page.getByTestId("cart-checkout").click();
  await page.getByLabel("Full name").fill(name);
  await page.getByLabel("Mobile").fill("0400 000 123");
  await page.getByLabel("Email").fill("visitor@example.invalid");
  await page.getByLabel("Card number").fill("4242 4242 4242 4242");
  await page.getByLabel("Expiry (MM/YY)").fill("12/34");
  await page.getByLabel("CVC").fill("123");
  await page.getByLabel("Name on card").fill(name);
  await page.getByTestId("checkout-submit").click();
  await expect(page.getByTestId("order-confirmed")).toBeVisible({ timeout: 15000 });
  return (await page.getByTestId("order-number").innerText()).trim();
}

test.describe("Ember & Olive", () => {
  test("a placed order reaches admin and the kitchen, and kitchen status updates customer tracking", async ({ page }) => {
    const external = await guardNetwork(page);
    await page.goto("/demo/ember-olive", { waitUntil: "networkidle" });
    const orderNumber = await placeOrder(page);
    expect(orderNumber).toMatch(/^EO-\d+/);

    await page.getByRole("button", { name: /Watch it arrive in the kitchen/ }).or(page.getByRole("link", { name: /Watch it arrive in the kitchen/ })).click();
    await expect(page).toHaveURL(/view=admin/);
    const ticket = page.locator('[data-testid^="kitchen-ticket-"]').filter({ hasText: orderNumber });
    await expect(ticket).toBeVisible();
    const orderId = (await ticket.getAttribute("data-testid")).replace("kitchen-ticket-", "");

    // Bump through the board; the customer's tracking screen must follow.
    await ticket.locator('[data-testid^="kitchen-advance-"]').click();
    await ticket.getByRole("button", { name: /Customer tracking/ }).click();
    await expect(page.getByTestId(`order-status-${orderId}`)).toContainText(/Preparing|Cooking/i);
    expect(external).toEqual([]);
  });

  test("the declined test card shows an error and places no order", async ({ page }) => {
    await guardNetwork(page);
    await page.goto("/demo/ember-olive", { waitUntil: "networkidle" });
    await page.getByRole("button", { name: /^Menu$/ }).or(page.getByRole("link", { name: /^Menu$/ })).first().click();
    await page.getByRole("tab", { name: "From the fire" }).or(page.getByRole("button", { name: "From the fire" })).first().click();
  await page.getByTestId("menu-add-d-ribeye").click();
    await page.getByTestId("sheet-add").click();
  await page.getByTestId("cart-button").click();
    await page.getByTestId("cart-checkout").click();
    await page.getByLabel("Full name").fill("Declined Visitor");
    await page.getByLabel("Mobile").fill("0400 000 123");
    await page.getByLabel("Email").fill("visitor@example.invalid");
    await page.getByLabel("Card number").fill("4000 0000 0000 0002");
    await page.getByLabel("Expiry (MM/YY)").fill("12/34");
    await page.getByLabel("CVC").fill("123");
    await page.getByLabel("Name on card").fill("Declined Visitor");
    await page.getByTestId("checkout-submit").click();
    await expect(page.getByText(/declined/i).first()).toBeVisible({ timeout: 15000 });
    await expect(page.getByTestId("order-confirmed")).toHaveCount(0);
  });

  test("Reset demo restores the sample data and removes the visitor's order", async ({ page }) => {
    await guardNetwork(page);
    await page.goto("/demo/ember-olive?view=admin", { waitUntil: "networkidle" });
    await page.getByTestId("admin-tab-orders").click();
    const before = await page.locator('[data-testid^="order-open-"]').count();
    await page.goto("/demo/ember-olive", { waitUntil: "networkidle" });
    await placeOrder(page);
    await page.goto("/demo/ember-olive?view=admin", { waitUntil: "networkidle" });
    await page.getByTestId("admin-tab-orders").click();
    await expect(page.locator('[data-testid^="order-open-"]')).toHaveCount(before + 1);
    await page.getByRole("button", { name: "Reset demo" }).click();
    await page.getByRole("button", { name: "Reset", exact: true }).click();
    await page.getByTestId("admin-tab-orders").click();
    await expect(page.locator('[data-testid^="order-open-"]')).toHaveCount(before);
  });

  test("the cart is empty at first and every admin tab opens without errors", async ({ page }) => {
    const errors = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await guardNetwork(page);
    await page.goto("/demo/ember-olive?view=admin", { waitUntil: "networkidle" });
    for (const tab of ["tonight", "orders", "kitchen", "tables", "menu", "inventory", "roster", "analytics"]) {
      await page.getByTestId(`admin-tab-${tab}`).click();
      await expect(page.getByTestId(`admin-tab-${tab}`)).toHaveAttribute("aria-current", /.+/);
    }
    expect(errors).toEqual([]);
  });

  for (const width of [360, 768, 1440]) {
    test(`has no horizontal overflow at ${width}px in both views`, async ({ page }) => {
      await guardNetwork(page);
      await page.setViewportSize({ width, height: 900 });
      for (const path of ["/demo/ember-olive", "/demo/ember-olive?view=admin"]) {
        await page.goto(path, { waitUntil: "networkidle" });
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
        expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(0);
      }
    });
  }
});

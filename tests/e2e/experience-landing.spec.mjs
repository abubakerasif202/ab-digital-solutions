import { expect, test } from "@playwright/test";

// The Experience Our Work landing page and its hand-off to the enquiry form. /api/analytics and
// /api/contact are intercepted, so nothing is stored or sent.
test.describe("Experience Our Work", () => {
  let events;
  let submissions;

  test.beforeEach(async ({ page }) => {
    events = [];
    submissions = [];
    await page.route("**/api/analytics", async (route) => {
      const body = route.request().postData();
      if (body) events.push(JSON.parse(body));
      await route.fulfill({ status: 204 });
    });
    await page.route("**/api/contact", async (route) => {
      submissions.push(JSON.parse(route.request().postData() ?? "{}"));
      await route.fulfill({ json: { ok: true } });
    });
  });

  test("shows the headline, three demos and working launch, admin and enquiry links", async ({ page }) => {
    await page.goto("/experience", { waitUntil: "networkidle" });
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Try our interactive demos.");
    await expect(page.getByText("Real interactions. Working features. No signup required.")).toBeVisible();
    const expected = { "ember-olive": "Ember & Olive", aurel: "AUREL Property Group", vanta: "VANTA Objects" };
    for (const [slug, name] of Object.entries(expected)) {
      const card = page.locator(`[data-showcase="${slug}"]`);
      await expect(card.getByRole("heading", { level: 2, name })).toBeVisible();
      await expect(card.getByRole("link", { name: /Launch Live Demo/ })).toHaveAttribute("href", `/demo/${slug}`);
      await expect(card.getByRole("link", { name: "Explore Admin Panel" })).toHaveAttribute("href", `/demo/${slug}?view=admin`);
      await expect(card.getByRole("link", { name: "Request Similar Project" })).toHaveAttribute("href", new RegExp(`^/contact\\?demo=${slug}&service=`));
    }
  });

  test("feature chips light up the matching part of the preview and are keyboard operable", async ({ page }) => {
    await page.goto("/experience", { waitUntil: "networkidle" });
    const card = page.locator('[data-showcase="ember-olive"]');
    await expect(card).toHaveAttribute("data-active", "ordering");
    await card.getByRole("button", { name: "Kitchen display" }).focus();
    await page.keyboard.press("Enter");
    await expect(card).toHaveAttribute("data-active", "kitchen");
    await expect(card.getByRole("button", { name: "Kitchen display" })).toHaveAttribute("aria-pressed", "true");
    await expect(card.getByText("Your order lands on the kitchen board")).toBeVisible();
  });

  test("has no horizontal overflow", async ({ page }) => {
    await page.goto("/experience", { waitUntil: "networkidle" });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(0);
  });

  test("Request Similar Project opens the enquiry form with the demo, its service and selectable features", async ({ page }) => {
    await page.goto("/experience", { waitUntil: "networkidle" });
    await page.locator('[data-showcase="aurel"]').getByRole("link", { name: "Request Similar Project" }).click();
    await page.waitForURL(/\/contact\?demo=aurel/);
    const form = page.getByRole("form", { name: "Project enquiry" });
    await expect(form.getByLabel(/Project you.re referencing/)).toHaveValue(/AUREL Property Group/);
    await expect(form.getByRole("checkbox", { name: "AI automation & business systems" })).toBeChecked();
    const features = form.getByTestId("demo-features");
    await expect(features).toBeVisible();
    await features.getByLabel("Inspection booking").check();
    await features.getByLabel("Lead management and sales pipeline").check();

    await form.getByRole("textbox", { name: "Name", exact: true }).fill("Demo Visitor");
    await form.getByRole("textbox", { name: /Email/ }).fill("visitor@example.invalid");
    await form.getByRole("textbox", { name: /Project details/ }).fill("We are a three-agent agency.");
    await form.getByRole("button", { name: /Send project enquiry/ }).click();
    await expect(page.getByText("Enquiry received")).toBeVisible();

    expect(submissions).toHaveLength(1);
    expect(submissions[0].services).toEqual(["AI automation & business systems"]);
    expect(submissions[0].projectReference).toContain("AUREL Property Group");
    expect(submissions[0].message).toContain("We are a three-agent agency.");
    expect(submissions[0].message).toContain("Demo explored: AUREL Property Group (Real estate)");
    expect(submissions[0].message).toContain("Features wanted: Inspection booking, Lead management and sales pipeline");
    expect(Object.keys(submissions[0])).not.toContain("feature");
  });

  test("an unknown demo parameter is ignored and the plain form still works", async ({ page }) => {
    await page.goto("/contact?demo=not-a-demo", { waitUntil: "networkidle" });
    await expect(page.getByTestId("demo-features")).toHaveCount(0);
    await expect(page.getByLabel(/Project you.re referencing/)).toHaveCount(0);
  });

  test("no demo event is sent when Do Not Track is on", async ({ page }) => {
    await page.addInitScript(() => Object.defineProperty(navigator, "doNotTrack", { get: () => "1" }));
    await page.goto("/demo/aurel", { waitUntil: "networkidle" });
    await page.waitForTimeout(600);
    expect(events.filter((event) => String(event.label ?? "").startsWith("demo:"))).toHaveLength(0);
  });

  test("demo interactions are measured through the existing analytics channel", async ({ page }) => {
    await page.goto("/demo/ember-olive", { waitUntil: "networkidle" });
    await expect.poll(() => events.some((event) => event.event_name === "cta_click" && event.label === "demo:launch:ember-olive")).toBe(true);
    await page.getByRole("link", { name: "Build This for My Business" }).click();
    await page.waitForURL(/\/contact\?demo=ember-olive/);
    expect(events.some((event) => event.label === "demo:enquiry:ember-olive")).toBe(true);
  });

  test("demo pages are crawlable in robots.txt and tell crawlers not to index them via meta and header", async ({ page }) => {
    const response = await page.goto("/demo/vanta", { waitUntil: "domcontentloaded" });
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", /noindex/);
    expect(response?.headers()["x-robots-tag"]).toMatch(/noindex,\s*nofollow/i);
    const robots = await page.request.get("/robots.txt");
    expect(await robots.text()).not.toContain("Disallow: /demo/");
  });

  test("a demo that is not catalogued is a 404", async ({ page }) => {
    const response = await page.goto("/demo/not-a-demo");
    expect(response?.status()).toBe(404);
  });
});

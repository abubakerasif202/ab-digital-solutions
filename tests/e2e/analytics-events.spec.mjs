import { expect, test } from "@playwright/test";

// First-party analytics wiring. Run against a local production server (QA_BASE_URL). Every
// /api/analytics and /api/contact request is intercepted, so nothing is stored or sent.
test.describe("conversion analytics events", () => {
  let events;

  test.beforeEach(async ({ page }) => {
    events = [];
    await page.route("**/api/analytics", async (route) => {
      const body = route.request().postData();
      if (body) events.push(JSON.parse(body));
      await route.fulfill({ status: 204 });
    });
    await page.route("**/api/contact", () => {
      throw new Error("A contact request was sent during analytics QA");
    });
  });

  test("a contact form emits one form_start without any field values", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/contact", { waitUntil: "networkidle" });
    await page.getByLabel("Name").fill("Analytics QA Person");
    await page.getByLabel("Email").fill("qa@example.invalid");
    await page.getByLabel("Name").fill("Analytics QA Person Again");

    await expect.poll(() => events.filter((event) => event.event_name === "form_start").length).toBe(1);
    const serialized = JSON.stringify(events);
    expect(serialized).not.toContain("Analytics QA Person");
    expect(serialized).not.toContain("qa@example.invalid");
    expect(events.find((event) => event.event_name === "form_start")).toMatchObject({ path: "/contact", label: "contact_form" });
  });

  test("the landing page view carries campaign attribution and later views do not", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about?utm_source=newsletter&utm_medium=email&utm_campaign=launch", { waitUntil: "networkidle" });
    await expect.poll(() => events.filter((event) => event.event_name === "page_view").length).toBeGreaterThan(0);
    expect(events.find((event) => event.event_name === "page_view").label).toBe("utm_source:newsletter|utm_medium:email|utm_campaign:launch");

    await page.locator('a[href="/services"]').first().click();
    await page.waitForURL("**/services");
    await expect.poll(() => events.filter((event) => event.event_name === "page_view").length).toBe(2);
    expect(events.filter((event) => event.event_name === "page_view")[1].label).toBeUndefined();
  });

  test("Virtual Studio entrance links are labelled", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about", { waitUntil: "networkidle" });
    // Prevent the navigation itself: only the click event matters here.
    await page.evaluate(() => window.addEventListener("click", (event) => event.preventDefault(), { capture: true, once: true }));
    await page.locator('a[href="/studio"]').first().click();
    await expect.poll(() => events.find((event) => event.event_name === "cta_click")?.label).toBe("studio_entry");
  });
});

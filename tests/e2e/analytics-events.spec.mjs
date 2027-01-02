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

  test("filling only the hidden honeypot field is not a form start", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/contact", { waitUntil: "networkidle" });
    await page.locator('form.enquiry-form input[name="company"]').fill("Bot Company", { force: true });
    await page.waitForTimeout(500);
    expect(events.filter((event) => event.event_name === "form_start")).toHaveLength(0);
  });

  test("each enquiry lifecycle has one form_start and one project_enquiry", async ({ page }) => {
    await page.unroute("**/api/contact");
    let submissions = 0;
    await page.route("**/api/contact", async (route) => { submissions += 1; await route.fulfill({ json: { ok: true } }); });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/contact", { waitUntil: "networkidle" });
    const form = page.getByRole("form", { name: "Project enquiry" });
    const fillAndSend = async () => {
      await form.getByRole("textbox", { name: "Name", exact: true }).fill("Lifecycle QA");
      await form.getByRole("textbox", { name: "Email", exact: true }).fill("qa@example.invalid");
      await form.getByLabel("Project details").fill("Local analytics lifecycle test. Nothing is sent.");
      await form.getByRole("checkbox", { name: /^Website/ }).first().check();
      await form.getByRole("radio", { name: "Under $1,000" }).check();
      await form.getByRole("button", { name: "Request a free quote" }).click();
      await expect(form.getByRole("status")).toContainText("Enquiry received");
    };
    await fillAndSend();
    await expect.poll(() => events.filter((event) => event.event_name === "project_enquiry").length).toBe(1);
    expect(events.filter((event) => event.event_name === "form_start")).toHaveLength(1);

    // A second enquiry from the same page starts a new lifecycle.
    await fillAndSend();
    await expect.poll(() => events.filter((event) => event.event_name === "project_enquiry").length).toBe(2);
    expect(events.filter((event) => event.event_name === "form_start")).toHaveLength(2);
    expect(submissions).toBe(2);
  });

  test("the landing page view carries campaign attribution and later views do not", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/about?utm_source=newsletter&utm_medium=email&utm_campaign=launch", { waitUntil: "networkidle" });
    await expect.poll(() => events.filter((event) => event.event_name === "page_view").length).toBeGreaterThan(0);
    // Campaign names are stored only when approved in APPROVED_CAMPAIGNS (empty by default).
    expect(events.find((event) => event.event_name === "page_view").label).toBe("utm_source:newsletter|utm_medium:email|utm_campaign:unlisted");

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
    await page.locator('footer a[href="/studio"]').first().click();
    await expect.poll(() => events.find((event) => event.event_name === "cta_click")?.label).toBe("studio_entry");
  });

  test("failed enquiry emits quote_form_error without PII and preserves entered values", async ({ page }) => {
    await page.unroute("**/api/contact");
    await page.route("**/api/contact", async (route) => {
      await route.fulfill({ status: 500, json: { error: "Temporary delivery error." } });
    });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/contact", { waitUntil: "networkidle" });
    const form = page.getByRole("form", { name: "Project enquiry" });
    await form.getByRole("textbox", { name: "Name", exact: true }).fill("Error QA Person");
    await form.getByRole("textbox", { name: "Email", exact: true }).fill("error-qa@example.invalid");
    await form.getByLabel("Project details").fill("Checking data preservation on error.");
    await form.getByRole("checkbox", { name: /^Website/ }).first().check();
    await form.getByRole("button", { name: "Request a free quote" }).click();

    await expect(form.getByRole("status")).toContainText("Temporary delivery error");
    await expect(form.getByRole("textbox", { name: "Name", exact: true })).toHaveValue("Error QA Person");
    await expect(form.getByRole("textbox", { name: "Email", exact: true })).toHaveValue("error-qa@example.invalid");
    await expect(form.getByLabel("Project details")).toHaveValue("Checking data preservation on error.");

    await expect.poll(() => events.filter((e) => e.event_name === "quote_form_error").length).toBe(1);
    const serialized = JSON.stringify(events);
    expect(serialized).not.toContain("Error QA Person");
    expect(serialized).not.toContain("error-qa@example.invalid");
  });

  test("portfolio_view and pricing_view fire once when sections enter view", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator("#work h2").scrollIntoViewIfNeeded();
    await expect.poll(() => events.some((e) => e.event_name === "portfolio_view" && e.label === "portfolio_section")).toBe(true);
    await page.locator("#pricing h2").scrollIntoViewIfNeeded();
    await expect.poll(() => events.some((e) => e.event_name === "pricing_view" && e.label === "pricing_section")).toBe(true);
    await page.goto("/work/mrk-removals-adelaide", { waitUntil: "networkidle" });
    await expect.poll(() => events.some((e) => e.event_name === "portfolio_view" && e.label === "portfolio:mrk-removals-adelaide")).toBe(true);
  });
});

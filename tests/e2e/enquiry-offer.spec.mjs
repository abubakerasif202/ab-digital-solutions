import { expect, test } from "@playwright/test";
import { contactServiceKeys } from "../../app/contact-options.ts";
import { captureAnalytics } from "./analytics-capture.mjs";

// Both enquiry forms: the $500 starting band, several related services, an exclusive
// "Not sure yet", readable validation and the payload the API receives. Delivery is
// intercepted here; tests/contact-route.test.mjs covers the route itself.
const forms = [
  { route: "/#contact", name: "homepage", selectBudget: (form) => form.getByLabel("Budget").selectOption("Under $1,000") },
  { route: "/contact", name: "contact page", selectBudget: (form) => form.getByRole("radio", { name: "Under $1,000" }).check() },
];

for (const { route, name, selectBudget } of forms) {
  test(`${name} form accepts the $500 band, several services and an exclusive “Not sure yet”`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    const submissions = [];
    await page.route("**/api/contact", async (request) => {
      submissions.push(request.request().postDataJSON());
      await request.fulfill({ json: { ok: true } });
    });
    await page.goto(route);
    const form = page.getByRole("form", { name: "Project enquiry" });
    await expect(form.getByText("Basic small business websites start from $500 AUD.", { exact: false })).toBeVisible();

    await form.getByRole("textbox", { name: "Name", exact: true }).fill("Offer QA");
    await form.getByRole("textbox", { name: "Email", exact: true }).fill("qa@example.invalid");
    await form.getByLabel("Project details").fill("Local browser test of the enquiry form. Nothing is sent.");

    const send = form.getByRole("button", { name: "Send project enquiry" });
    await send.click();
    await expect(form.locator("#services-error")).toHaveText("Choose at least one service, or “Not sure yet”.");
    expect(submissions).toHaveLength(0);

    const website = form.getByRole("checkbox", { name: /^Website/ }).first();
    const seo = form.getByRole("checkbox", { name: "SEO & local visibility" });
    const automation = form.getByRole("checkbox", { name: "AI automation & business systems" });
    const unsure = form.getByRole("checkbox", { name: "Not sure yet" });
    await website.check();
    await seo.check();
    await automation.check();
    await expect(form.locator("#services-error")).toHaveCount(0);

    // "Not sure yet" clears the others, and choosing a service clears it again.
    await unsure.check();
    await expect(form.getByRole("checkbox", { checked: true })).toHaveCount(1);
    await expect(unsure).toBeChecked();
    await seo.check();
    await expect(unsure).not.toBeChecked();
    await website.check();
    await automation.check();

    const toggle = form.getByText("Add more detail (optional)", { exact: true });
    const phone = form.locator("#phone");
    await expect(phone).toBeHidden();
    await toggle.focus();
    await toggle.press("Enter");
    await phone.fill("0400 000 000");
    await form.locator("#business").fill("Offer QA");
    await selectBudget(form);
    await toggle.press("Space");
    await expect(phone).toBeHidden();
    await phone.evaluate((input) => input.setCustomValidity("Check phone"));
    await send.click();
    await expect(phone).toBeFocused();
    expect(submissions).toHaveLength(0);
    await phone.evaluate((input) => input.setCustomValidity(""));
    await toggle.click();
    await expect(phone).toBeHidden();
    await send.click();
    await expect(form.getByRole("status")).toContainText("Enquiry received");
    expect(submissions).toHaveLength(1);
    expect(submissions[0].phone).toBe("0400 000 000");
    expect(submissions[0].business).toBe("Offer QA");
    expect(submissions[0].budget).toBe("Under $1,000");
    expect([...submissions[0].services].sort()).toEqual(
      [await website.getAttribute("value"), "SEO & local visibility", "AI automation & business systems"].sort(),
    );
  });
}

test("legacy and new AI automation links preselect the AI automation option", async ({ page }) => {
  for (const query of ["custom-software-business-systems", "ai-automation", encodeURIComponent("Custom software & business systems")]) {
    await page.goto(`/contact?service=${query}`);
    await expect(page.locator('form.enquiry-form input[name="service"]:checked')).toHaveValue("AI automation & business systems");
  }
});

test("Services page leads to the AI automation workflow and its enquiry option", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/services");
  await page.getByRole("link", { name: "See an example automation workflow" }).click();
  const section = page.locator("#ai-automation");
  await expect(section.getByRole("heading", { name: "AI Automation & Business Systems" })).toBeInViewport();
  await expect(section.getByText("Example workflow", { exact: true })).toBeVisible();
  for (const stage of ["Starts", "Automated", "Reviewed"]) await expect(section.getByText(stage, { exact: true })).toBeVisible();
  await section.getByRole("link", { name: "Enquire about AI automation" }).click();
  await expect(page).toHaveURL(/\/contact\?service=custom-software-business-systems$/);
  await expect(page.locator('form.enquiry-form input[name="service"]:checked')).toHaveValue("AI automation & business systems");
});

// A case study's enquiry buttons carry the service that case study evidences, so the enquiry form
// opens with that service already chosen instead of a blank form. 247-inventory-system is cited
// as proof by a service; mrk-removals-adelaide is not and uses the fallback service. The second
// case runs at phone width with the keyboard.
const caseStudies = [
  { slug: "247-inventory-system", viewport: { width: 1440, height: 900 }, activate: (link) => link.click() },
  { slug: "mrk-removals-adelaide", viewport: { width: 390, height: 844 }, activate: async (link) => { await link.focus(); await link.press("Enter"); } },
];
for (const { slug, viewport, activate } of caseStudies) {
  test(`case study ${slug} opens the enquiry form with its related service selected (${viewport.width}px)`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    // Registered before navigation so no event can reach a real endpoint.
    const { events } = await captureAnalytics(page);
    await page.route("**/api/contact", (route) => route.fulfill({ json: { ok: true } }));
    await page.goto(`/work/${slug}`);
    const related = await page.getByRole("link", { name: /^Related service/ }).getAttribute("href");
    const serviceSlug = related.replace("/services/", "");
    const expectedHref = `/contact?service=${serviceSlug}&project=${slug}`;
    const label = slug === "247-inventory-system" ? "Discuss a system like this" : "Discuss a website like this";
    const quotes = page.locator("main").getByRole("link", { name: label, exact: true });
    await expect(quotes).toHaveCount(2);
    for (const quote of await quotes.all()) await expect(quote).toHaveAttribute("href", expectedHref);

    // The landing page view is sent by the same commit that starts click tracking, so activate only after it.
    await expect.poll(() => events.filter((e) => e.event_name === "page_view" && e.path === `/work/${slug}`).length).toBe(1);
    await activate(quotes.first());
    await expect(page).toHaveURL(new RegExp(`/contact\\?service=${serviceSlug}&project=${slug}$`));
    const form = page.getByRole("form", { name: "Project enquiry" });
    const checked = form.locator('input[name="service"]:checked');
    await expect(checked).toHaveCount(1);
    await expect(checked).toHaveValue(contactServiceKeys[serviceSlug]);

    // One quote click is recorded once, with its usual label; the service query never reaches analytics.
    await expect.poll(() => events.filter((e) => e.event_name === "page_view" && e.path === "/contact").length).toBe(1);
    await expect.poll(() => events.filter((e) => e.event_name === "cta_click")).toEqual([expect.objectContaining({ label: "project_cta", path: `/work/${slug}` })]);
    expect(events.filter((e) => e.event_name === "form_start")).toHaveLength(0);
    expect(JSON.stringify(events)).not.toContain("service=");
    expect(JSON.stringify(events)).not.toContain("project=");
    await expect(form.getByLabel(/Project you’re referencing/)).toHaveValue(/\S/);

    // The preselection is only a starting point: other services can be added, and "Not sure yet" still clears it.
    const preselected = form.locator(`input[name="service"][value="${contactServiceKeys[serviceSlug]}"]`);
    const other = form.getByRole("checkbox", { name: "SEO & local visibility" });
    await other.check();
    await expect(checked).toHaveCount(contactServiceKeys[serviceSlug] === "SEO & local visibility" ? 1 : 2);
    await form.getByRole("checkbox", { name: "Not sure yet" }).check();
    await expect(preselected).not.toBeChecked();
    await expect(checked).toHaveCount(1);
  });
}

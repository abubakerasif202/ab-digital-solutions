import { test, expect } from "@playwright/test";
import { captureAnalytics } from "./analytics-capture.mjs";

const TAGGED = "/?utm_source=google&utm_medium=organic&utm_campaign=gbp";

async function submitFromContactPage(page, { measured = true } = {}) {
  const submissions = [];
  const analytics = await captureAnalytics(page);
  await page.route("**/api/contact", (route) => {
    submissions.push(route.request().postDataJSON());
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto(TAGGED);
  await page.waitForLoadState("networkidle");
  await page.goto("/contact");
  const form = page.locator("form.enquiry-form");
  await form.getByLabel("Name").fill("Test Sender");
  await form.getByLabel("Email").fill("sender@example.com");
  await form.getByRole("checkbox", { name: "Website design & development" }).check({ force: true });
  await form.getByRole("radio", { name: "Under $1,000" }).check({ force: true });
  await form.locator('textarea[name="message"]').fill("Intercepted test enquiry.");
  await form.locator('button[type="submit"]').click();
  await expect(form).toHaveAttribute("data-state", "success");
  if (measured) {
    await expect.poll(() => analytics.events.map((event) => event.event_name)).toContain("project_enquiry");
  } else {
    // With an opt-out signal on, nothing is sent at all, by beacon or any other request.
    await page.waitForLoadState("networkidle");
    expect(analytics.requests()).toBe(0);
    expect(analytics.events).toEqual([]);
  }
  const sent = JSON.stringify(analytics.events);
  for (const personal of ["Test Sender", "sender@example.com", "Intercepted test enquiry"]) expect(sent).not.toContain(personal);
  return submissions;
}

test("a tagged arrival travels with the enquiry after internal navigation", async ({ page }) => {
  const submissions = await submitFromContactPage(page);
  expect(submissions).toHaveLength(1);
  expect(submissions[0].attribution).toEqual({ source: "google", medium: "organic", campaign: "gbp", landingPage: "/" });
});

test("Global Privacy Control keeps campaign details out of the enquiry", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true }));
  const submissions = await submitFromContactPage(page, { measured: false });
  expect(submissions[0].attribution).toEqual({});
});

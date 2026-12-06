import { test, expect } from "@playwright/test";

const TAGGED = "/?utm_source=google&utm_medium=organic&utm_campaign=gbp";

async function submitFromContactPage(page) {
  const submissions = [];
  await page.route("**/api/analytics", (route) => route.fulfill({ status: 204 }));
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
  return submissions;
}

test("a tagged arrival travels with the enquiry after internal navigation", async ({ page }) => {
  const submissions = await submitFromContactPage(page);
  expect(submissions).toHaveLength(1);
  expect(submissions[0].attribution).toEqual({ source: "google", medium: "organic", campaign: "gbp", landingPage: "/" });
});

test("Global Privacy Control keeps campaign details out of the enquiry", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(Navigator.prototype, "globalPrivacyControl", { get: () => true }));
  const submissions = await submitFromContactPage(page);
  expect(submissions[0].attribution).toEqual({});
});

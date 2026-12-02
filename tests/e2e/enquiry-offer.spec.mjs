import { expect, test } from "@playwright/test";

// Both enquiry forms: the $500 starting band, several related services, an exclusive
// "Not sure yet", readable validation and the payload the API receives. Delivery is
// intercepted here; tests/contact-route.test.mjs covers the route itself.
const forms = [
  { route: "/#contact", name: "homepage", selectBudget: (form) => form.getByLabel("Budget").selectOption("$500–$2,000") },
  { route: "/contact", name: "contact page", selectBudget: (form) => form.getByRole("radio", { name: "$500–$2,000" }).check() },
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

    await selectBudget(form);
    await send.click();
    await expect(form.getByRole("status")).toContainText("Enquiry received");
    expect(submissions).toHaveLength(1);
    expect(submissions[0].budget).toBe("$500–$2,000");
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
  await page.getByRole("link", { name: /AI Automation & Business Systems: see an example workflow/ }).click();
  const section = page.locator("#ai-automation");
  await expect(section.getByRole("heading", { name: "AI Automation & Business Systems" })).toBeInViewport();
  await expect(section.getByText("Example workflow", { exact: true })).toBeVisible();
  for (const stage of ["Starts", "Automated", "Reviewed"]) await expect(section.getByText(stage, { exact: true })).toBeVisible();
  await section.getByRole("link", { name: "Enquire about AI automation" }).click();
  await expect(page).toHaveURL(/\/contact\?service=custom-software-business-systems$/);
  await expect(page.locator('form.enquiry-form input[name="service"]:checked')).toHaveValue("AI automation & business systems");
});

import { expect, test } from "@playwright/test";

test("hero identity copy clears the fixed header at every layout breakpoint", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 375, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: width < 768 ? 844 : 1024 });
    await page.goto("/", { waitUntil: "networkidle" });
    const geometry = await page.evaluate(() => ({
      headerBottom: document.querySelector(".site-header").getBoundingClientRect().bottom,
      copyTop: document.querySelector("#hero-heading").getBoundingClientRect().top,
    }));
    expect(geometry.copyTop, `identity copy at ${width}px`).toBeGreaterThanOrEqual(geometry.headerBottom);
  }
});

test("featured cards expose project titles and sibling View project / Visit website links", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.locator("#work .work-lead-card h3 a")).toHaveCount(3);
  const cards = page.locator(".home-work-card article.project-card");
  await expect(cards).toHaveCount(3);
  for (const card of await cards.all()) {
    const title = await card.locator("h3 a").innerText();
    expect(title.trim().length).toBeGreaterThan(0);
    await expect(card.getByRole("link", { name: "View project" })).toHaveAttribute("href", /^\/work\//);
    const visit = card.getByRole("link", { name: /Visit website/ });
    if (await visit.count()) {
      await expect(visit).toHaveAttribute("target", "_blank");
      await expect(visit).toHaveAttribute("rel", "noopener noreferrer");
    }
  }
});

test("direct contact values remain readable inside their rows at every layout width", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 375, 390, 640, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ["/", "/contact"]) {
      await page.goto(route, { waitUntil: "networkidle" });
      const contacts = page.locator(".studio-contact-rows strong");
      await expect(contacts).toHaveCount(4);
      for (const contact of await contacts.all()) {
        await contact.scrollIntoViewIfNeeded();
        const geometry = await contact.evaluate((element) => {
          const value = element.getBoundingClientRect();
          const row = element.closest("a").getBoundingClientRect();
          return { width: value.width, left: value.left, right: value.right, rowLeft: row.left, rowRight: row.right, rowHeight: row.height, scroll: element.scrollWidth, client: element.clientWidth };
        });
        expect(geometry.width, `${route} contact width at ${width}px`).toBeGreaterThan(100);
        expect(geometry.rowHeight).toBeGreaterThanOrEqual(44);
        expect(geometry.left).toBeGreaterThanOrEqual(geometry.rowLeft);
        expect(geometry.right).toBeLessThanOrEqual(geometry.rowRight);
        expect(geometry.scroll).toBeLessThanOrEqual(geometry.client + 1);
      }
    }
  }
});

test("editorial accents and primary actions follow the Sydney night palette", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const route of ["/work", "/services", "/about", "/contact"]) {
    await page.goto(route, { waitUntil: "networkidle" });
    const accent = page.locator("h1 em, h1 .accent-serif").first();
    await expect(accent).toHaveCSS("color", "rgb(134, 222, 255)");
    const button = route === "/work" ? page.locator("footer .button-primary") : page.locator("main .button-primary").first();
    await expect(button).toHaveCSS("background-color", "rgb(40, 84, 219)");
    await expect(button).toHaveCSS("color", "rgb(255, 255, 255)");
  }
  await page.goto("/", { waitUntil: "networkidle" });
  const heading = page.locator("#hero-heading");
  await expect(heading).toHaveCSS("font-style", "normal");
  await expect(heading).toHaveCSS("color", "rgb(250, 249, 246)");
  await expect(page.locator(".folio-hero-actions .button-primary")).toHaveCSS("background-color", "rgb(239, 213, 161)");
  await expect(page.locator(".folio-hero-actions .button-primary")).toHaveCSS("color", "rgb(20, 20, 19)");
});

test("mobile service cards are directly readable with keyboard-accessible links", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/", { waitUntil: "networkidle" });
  const groups = page.locator("#services .service-accordion details");
  await expect(groups).toHaveCount(5);
  await groups.filter({ hasText: "Business software" }).locator("summary").press("Enter");
  const automationLink = page.locator("#services").getByRole("link", { name: /AI automation & systems/i });
  await expect(automationLink).toBeVisible();
  await automationLink.focus();
  await expect(automationLink).toBeFocused();
  await expect(automationLink).toHaveCSS("outline-style", "solid");
});

test("studio entrance offers both paths within the first phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/studio", { waitUntil: "networkidle" });
  const enter = page.getByRole("button", { name: "Enter the Studio" });
  const skip = page.getByRole("link", { name: "Explore without 3D" });
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Virtual Studio");
  await expect(enter).toBeInViewport({ ratio: 1 });
  await enter.focus();
  await page.keyboard.press("Tab");
  await expect(skip).toBeFocused();
  await expect(skip).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#studio-content$/);
  await expect(page.getByRole("heading", { name: "Projects and services" })).toBeInViewport();
  await expect(page.getByRole("link", { name: "View all work" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Explore services", exact: true })).toBeVisible();
  await expect(page.locator(".ab-spatial-canvas")).toHaveCount(0);
});

for (const width of [390, 1135]) {
  test(`homepage contact choices are visible and submit the existing value at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    let submission;
    await page.route("**/api/contact", async (route) => {
      submission = route.request().postDataJSON();
      await route.fulfill({ json: { ok: true } });
    });
    await page.goto("/", { waitUntil: "networkidle" });
    await page.locator(".folio-hero-actions").getByRole("link", { name: "Get a free quote" }).click();
    const form = page.locator("#contact form");
    await expect(page.getByRole("heading", { name: /talk about your project/i })).toBeVisible();
    for (const label of ["Website design & development", "E-commerce solutions", "AI automation & business systems", "SEO & local visibility", "Digital marketing", "Branding & content", "Website care & support", "Not sure yet"]) {
      await expect(form.getByRole("checkbox", { name: label, exact: true }).locator("..")).toBeVisible();
    }
    await form.locator("#full-name").fill("Browser Test");
    await form.locator("#email").fill("browser@example.com");
    await form.locator("#message").fill("Local browser test of the enquiry form; do not send.");
    await form.getByRole("button", { name: "Get a free quote" }).click();
    await expect(form.getByText("Choose at least one service, or “Not sure yet”.")).toBeVisible();
    expect(submission).toBeUndefined();
    const seo = form.getByRole("checkbox", { name: "SEO & local visibility" });
    await seo.focus();
    await page.keyboard.press("Space");
    await expect(seo).toBeChecked();
    await form.getByRole("button", { name: "Get a free quote" }).click();
    await expect.poll(() => submission?.services).toEqual(["SEO & local visibility"]);
  });
}

test("short landscape studio entrance scrolls with the document", async ({ page }) => {
  await page.setViewportSize({ width: 740, height: 360 });
  await page.goto("/studio");
  const link = page.getByRole("link", { name: "Explore without 3D" });
  await link.scrollIntoViewIfNeeded();
  await expect(link).toBeInViewport({ ratio: 1 });
  const scroll = await page.locator("[data-entrance]").evaluate(stage => ({
    stage: stage.scrollTop,
    page: window.scrollY,
  }));
  expect(scroll.stage).toBe(0);
  expect(scroll.page).toBeGreaterThan(0);
});

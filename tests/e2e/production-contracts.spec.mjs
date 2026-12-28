import { test, expect } from "@playwright/test";
import { servicePages } from "../../app/services/service-data.ts";
import { allLandingPages } from "../../app/services/landing-data.ts";

const expectedBudgets = [
  "Under $1,000", "$1,000\u2013$2,000", "$2,000\u2013$4,000",
  "$4,000\u2013$8,000", "$8,000\u2013$15,000", "$15,000+",
  "Not sure \u2014 discuss my project",
];
const expectedServices = [
  "Web Design Sydney", "E-commerce Website Development",
  "SEO & Local Visibility", "Branding & Website Content",
  "Digital Marketing", "Website Maintenance & Support",
  "AI Automation & Business Systems",
];
// The footer lists every core service, then every keyword landing page, straight from the registries.
const expectedFooterLinks = [...servicePages.map((service) => service.title), ...allLandingPages.map((page) => page.title)];

test("homepage and contact use identical budget choices and preselect canonical service slugs", async ({ page }) => {
  await page.goto("/");
  // The homepage form offers budget as a select; its empty "no budget" option is not a band.
  const homeOptions = await page.locator('form.enquiry-form select[name="budget"] option').evaluateAll(
    (options) => options.map((option) => option.value).filter(Boolean),
  );
  expect(homeOptions).toEqual(expectedBudgets);

  await page.goto("/contact?service=custom-software-business-systems");
  const contactOptions = await page.locator('form.enquiry-form input[name="budget"]').evaluateAll(
    (inputs) => inputs.map((input) => input.value),
  );
  expect(contactOptions).toEqual(homeOptions);
  await expect(page.locator('form.enquiry-form input[name="service"]:checked')).toHaveValue("AI automation & business systems");
});

test("work index displays all 19 case-study cards, current Jufaja domain and technology badges", async ({ page }) => {
  await page.goto("/work");
  const cards = page.locator("article.gr-wi-card");
  await expect(cards).toHaveCount(19);
  await expect(cards.first().locator(".gr-browser-bar")).toContainText("jufajaconstructions.com.au");
  await expect(cards.first().locator(".live-label")).toContainText("Live website");
  for (const index of [16, 17, 18]) {
    const card = cards.nth(index);
    await expect(card.locator(".gr-wi-heading .gr-kicker")).not.toBeEmpty();
    await expect(card.locator(".gr-wi-stack-badge").first()).not.toBeEmpty();
    await expect(card.locator(".gr-wi-cta")).toContainText("View project");
  }
});

test("mobile category pills stay on one horizontally scrollable row", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/work");
  const rails = page.locator(".work-index-filters");
  await expect(rails).toHaveCount(2);
  for (const filters of await rails.all()) {
    const result = await filters.evaluate((element) => ({
      wrap: getComputedStyle(element).flexWrap,
      client: element.clientWidth,
      scroll: element.scrollWidth,
      buttonWraps: [...element.querySelectorAll("button")].some((button) => getComputedStyle(button).whiteSpace !== "nowrap"),
    }));
    expect(result.wrap).toBe("nowrap");
    expect(result.scroll).toBeGreaterThan(result.client);
    expect(result.buttonWraps).toBeFalsy();
  }
});

test("desktop category rail is aligned with the content column instead of the viewport edge", async ({ page }) => {
  for (const width of [1440, 2560]) {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/work");
    const column = await page.locator(".work-index-hero h1").boundingBox();
    for (const filters of await page.locator(".work-index-filters").all()) {
      const rail = await filters.boundingBox();
      expect(Math.abs(rail.x - column.x), `rail left at ${width}px`).toBeLessThanOrEqual(2);
      expect(rail.x + rail.width, `rail right at ${width}px`).toBeLessThanOrEqual(width - column.x + 2);
    }
  }
});

test("phone category rail still scrolls sideways inside the viewport", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/work");
  const rail = page.getByRole("group", { name: "Filter by sector" });
  const state = await rail.evaluate((element) => {
    const style = getComputedStyle(element);
    const before = element.scrollLeft;
    element.scrollLeft = 120;
    const box = element.getBoundingClientRect();
    return {
      overflowX: style.overflowX, overflows: element.scrollWidth > element.clientWidth, scrolled: element.scrollLeft > before,
      left: box.left, right: box.right, scrollbar: style.scrollbarColor,
    };
  });
  expect(state.overflowX).toBe("auto");
  expect(state.overflows).toBe(true);
  expect(state.scrolled).toBe(true);
  expect(state.left).toBeGreaterThanOrEqual(0);
  expect(state.right).toBeLessThanOrEqual(390);
  expect(state.scrollbar).not.toBe("auto");
});

test("case-study pagination includes project 17 to 19 before wrapping", async ({ page }) => {
  for (const [slug, next] of [
    ["fresh-stop", "wild-pest-solutions"],
    ["wild-pest-solutions", "on-call-trailers"],
    ["on-call-trailers", "mrk-removals-adelaide"],
    ["mrk-removals-adelaide", "jufaja-homes"],
  ]) {
    await page.goto(`/work/${slug}`);
    await expect(page.locator("nav.gr-cs-next a.gr-cs-next-link")).toHaveAttribute("href", `/work/${next}`);
  }
});

test("global header/footer, service index and JSON-LD remain complete across routes", async ({ page }) => {
  for (const route of [
    "/", "/work", "/work/jufaja-homes", "/services",
    "/services/custom-software-business-systems", "/studio",
    "/about", "/contact", "/privacy",
  ]) {
    await page.goto(route);
    const header = page.locator("nav#primary-navigation");
    for (const href of ["/work", "/services", "/about", "/contact", "/experience", "/studio", "/#process"]) {
      await expect(header.locator(`a[href="${href}"]`)).toHaveCount(1);
    }
    const pricingHref = route === "/" ? "#pricing" : "/guides/website-cost-australia";
    await expect(header.locator(`a[href="${pricingHref}"]`)).toHaveCount(1);
    const footerServices = page.locator('footer nav[aria-label="Footer services"] a');
    await expect(footerServices).toHaveCount(expectedFooterLinks.length);
    const footerLabels = await footerServices.allTextContents();
    expect(footerLabels).toEqual(expectedFooterLinks);
    expect(footerLabels.slice(0, expectedServices.length)).toEqual(expectedServices);
    for (const label of ["WhatsApp", "LinkedIn", "GitHub", "Facebook", "Instagram"]) {
      await expect(page.locator("footer").getByRole("link", { name: new RegExp(label, "i") }).first()).toBeAttached();
    }

    const structured = await page.locator('script[type="application/ld+json"]').evaluateAll((nodes) =>
      nodes.flatMap((node) => {
        try {
          const value = JSON.parse(node.textContent || "{}");
          return Array.isArray(value["@graph"]) ? value["@graph"] : [value];
        } catch { return []; }
      }),
    );
    for (const breadcrumb of structured.filter((entry) => entry["@type"] === "BreadcrumbList")) {
      for (const item of breadcrumb.itemListElement || []) {
        expect(typeof item.name).toBe("string");
        expect(item.name.trim().length).toBeGreaterThan(0);
      }
    }
    if (route.startsWith("/services/")) {
      expect(structured.some((entry) => entry["@type"] === "FAQPage")).toBeTruthy();
    }
  }
});

test("phone filters expand, retain a selection on reload and reset", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto("/work");
  const toggle = page.locator(".work-filter-toggle");
  await toggle.click();
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
  for (const group of await page.locator(".work-index-filters").all()) {
    expect(await group.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBeTruthy();
  }
  await page.getByRole("button", { name: "Manage bookings" }).click();
  await expect(page).toHaveURL(/goal=bookings/);
  await page.reload();
  await expect(page.locator(".work-filter-summary")).toContainText("Manage bookings");
  await page.getByRole("button", { name: "Sell products" }).click();
  await expect(page).toHaveURL(/goal=products/);
  await page.goBack();
  await expect(page.locator(".work-filter-summary")).toContainText("Manage bookings");
  await page.goForward();
  await expect(page.locator(".work-filter-summary")).toContainText("Sell products");
  await page.getByRole("button", { name: "Clear filter" }).click();
  await expect(page.locator(".work-filter-summary")).toContainText("All work");
  await expect(page).not.toHaveURL(/goal=/);
});

test("unknown portfolio filter displays an explicit empty state with reset action", async ({ page }) => {
  await page.goto("/work?industry=NonexistentSector");
  await expect(page.getByRole("heading", { name: "No projects match that filter." })).toBeVisible();
  await page.getByRole("button", { name: "Show all projects" }).click();
  await expect(page.locator("article.gr-wi-card")).toHaveCount(19);
});

test("hero text stays within its column across breakpoints", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready.then(() => true));
  for (const width of [360, 390, 430, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    const heading = page.locator("#hero-heading");
    await expect(heading).toBeVisible();
    expect(await heading.evaluate(el => el.scrollWidth <= el.clientWidth + 1), String(width)).toBeTruthy();
  }
});

test("all portfolio stories show their own capture and design decision", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/work");
  const paths = await page.locator(".gr-wi-card a[href^='/work/']").evaluateAll(links =>
    Array.from(new Set(links.map(link => link.getAttribute("href")))));
  expect(paths).toHaveLength(19);
  const notes = new Set();
  for (const path of paths) {
    await page.goto(path);
    const cover = page.locator(".gr-cs-hero-media");
    await expect(cover).toBeVisible();
    await expect.poll(() => cover.locator("img").evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
    await expect(cover.getByRole("link", { name: /Full size/ })).toHaveAttribute("href", /ab-portfolio-/);
    const note = page.locator(".case-design-note");
    await expect(note).not.toBeEmpty();
    notes.add(await note.innerText());
  }
  expect(notes.size).toBe(paths.length);
});

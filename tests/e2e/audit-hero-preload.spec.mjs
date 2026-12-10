import { expect, test } from "@playwright/test";

const heroImage = "/site/ab-digital-premium/assets/ab-portfolio-jufaja-homes.webp";

test("prefetching home from a service route does not fetch its hero image", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const images = [];
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === heroImage) images.push(request.url());
  });
  const prefetch = page.waitForResponse((response) => {
    const url = new URL(response.url());
    return url.pathname === "/" && url.searchParams.has("_rsc") && response.ok();
  });
  await page.goto("/services/web-design-sydney");
  await prefetch;
  await page.waitForLoadState("networkidle");
  expect(images).toEqual([]);
});

for (const width of [390, 1440]) {
  test(`home loads the primary Jufaja project preview cleanly at ${width}px without 3D Studio assets`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const studioRequests = [];
    const heroRequests = [];
    page.on("request", (request) => {
      const path = new URL(request.url()).pathname;
      if (path === heroImage) heroRequests.push(path);
      if (path.includes("/studio/models/") || path.includes("/studio/textures/")) studioRequests.push(path);
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(heroRequests).toEqual([heroImage]);
    expect(studioRequests).toEqual([]);
  });
}

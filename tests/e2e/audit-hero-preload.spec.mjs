import { expect, test } from "@playwright/test";

// The manual stage uses the full-width portfolio capture.
const heroImage = "/site/ab-digital-premium/assets/ab-portfolio-jufaja-homes.webp";

// The stage serves its sources through the Next image optimiser, so a request
// is identified by the source path it asks for, raw or via /_next/image?url=.
function sourcePath(requestUrl) {
  const url = new URL(requestUrl);
  return url.pathname === "/_next/image" ? url.searchParams.get("url") : url.pathname;
}

test("prefetching home from a service route does not fetch its hero image", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const images = [];
  page.on("request", (request) => {
    if (sourcePath(request.url()) === heroImage) images.push(request.url());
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
      if (sourcePath(request.url()) === heroImage) heroRequests.push(request.url());
      if (path.includes("/studio/models/") || path.includes("/studio/textures/")) studioRequests.push(path);
    });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    // Exactly one optimised candidate of the primary preview, sized for the viewport.
    expect(heroRequests).toHaveLength(1);
    expect(new URL(heroRequests[0]).pathname).toBe("/_next/image");
    expect(Number(new URL(heroRequests[0]).searchParams.get("w"))).toBeLessThan(2400);
    expect(studioRequests).toEqual([]);
  });
}

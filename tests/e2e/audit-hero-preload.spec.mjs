import { expect, test } from "@playwright/test";

// The manual stage leads with the verified MRK Removals capture.
const heroImage = "/site/ab-digital-premium/assets/ab-portfolio-mrk-removals-adelaide.jpg";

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
  test(`home loads the primary MRK Removals project preview cleanly at ${width}px without 3D Studio assets`, async ({ page }) => {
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
    // Every request for the primary preview uses the Next image optimiser sized below 2400 px
    // (the hero stage and featured portfolio card may select distinct responsive candidates at desktop widths).
    expect(heroRequests.length).toBeGreaterThanOrEqual(1);
    expect(heroRequests.length).toBeLessThanOrEqual(2);
    for (const req of heroRequests) {
      expect(new URL(req).pathname).toBe("/_next/image");
      expect(Number(new URL(req).searchParams.get("w"))).toBeLessThan(2400);
    }
    expect(studioRequests).toEqual([]);
  });
}

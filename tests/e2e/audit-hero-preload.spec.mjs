import { expect, test } from "@playwright/test";

const plate = /\/cinematic\/sydney-plate-harbour(?:-[a-z]+)?\.webp$/;

test("prefetching home from a service route does not fetch its hero image", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const images = [];
  page.on("request", request => { if (plate.test(request.url())) images.push(request.url()); });
  const prefetch = page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname === "/" && url.searchParams.has("_rsc") && response.ok();
  });
  await page.goto("/services/web-design-sydney");
  await prefetch;
  await page.waitForLoadState("networkidle");
  expect(images).toEqual([]);
});

for (const [width, variant] of [[390, "mobile"], [1440, "desktop"]]) {
  test(`home loads only the ${variant} hero image at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const images = [];
    page.on("request", request => { if (plate.test(request.url())) images.push(new URL(request.url()).pathname); });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(images).toEqual([`/cinematic/sydney-plate-harbour-${variant}.webp`]);
  });
}

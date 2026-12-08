import { expect, test } from "@playwright/test";

const mobilePlate = "/cinematic/sydney-plate-harbour-mobile.webp";
const desktopPlate = "/cinematic/sydney-ruby-v3-poster.webp";
const isPlate = (url) => [mobilePlate, desktopPlate].includes(new URL(url).pathname);

test("prefetching home from a service route does not fetch its hero image", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const images = [];
  page.on("request", request => { if (isPlate(request.url())) images.push(request.url()); });
  const prefetch = page.waitForResponse(response => {
    const url = new URL(response.url());
    return url.pathname === "/" && url.searchParams.has("_rsc") && response.ok();
  });
  await page.goto("/services/web-design-sydney");
  await prefetch;
  await page.waitForLoadState("networkidle");
  expect(images).toEqual([]);
});

for (const [width, variant, source] of [[390, "mobile", mobilePlate], [1440, "desktop", desktopPlate]]) {
  test(`home loads only the ${variant} hero image at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    const images = [];
    page.on("request", request => { if (isPlate(request.url())) images.push(new URL(request.url()).pathname); });
    await page.goto("/");
    await page.waitForLoadState("networkidle");
    expect(images).toEqual([source]);
  });
}

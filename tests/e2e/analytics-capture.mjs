// The site sends analytics as Blob beacons, and some engines do not expose a Blob request body to Playwright.
// So the body is read in the page, where the site hands it to sendBeacon, and the network requests are counted
// separately. Both are needed: `events` says what was sent, `requests()` says that anything left the page.
export async function captureAnalytics(page) {
  const events = [];
  let requests = 0;
  await page.exposeFunction("__qaAnalytics", (body) => events.push(JSON.parse(body)));
  await page.addInitScript(() => {
    // Keeps each Blob's text so the body is known at the moment of sending, not after an asynchronous read.
    window.Blob = class extends Blob {
      constructor(parts = [], options) {
        super(parts, options);
        this.qaText = parts.join("");
      }
    };
    const send = navigator.sendBeacon.bind(navigator);
    navigator.sendBeacon = (url, body) => {
      if (String(url).endsWith("/api/analytics")) window.__qaAnalytics(typeof body === "string" ? body : body.qaText);
      return send(url, body);
    };
  });
  await page.route("**/api/analytics", (route) => {
    requests += 1;
    return route.fulfill({ status: 204 });
  });
  return { events, requests: () => requests };
}

/** Follows a primary navigation link, opening the menu first where the layout collapses it. */
export async function followPrimaryLink(page, name) {
  const link = page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name, exact: true });
  if (!(await link.isVisible())) await page.getByRole("button", { name: "Open menu" }).click();
  await link.click();
}

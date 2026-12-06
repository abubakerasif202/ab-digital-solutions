// A device preset does not choose the engine when the base config names a browser, so every Playwright
// project must name its own. CI runs only Node tests, which makes this the enforced guard.
import { test } from "node:test";
import assert from "node:assert/strict";

const load = async (browsers) => {
  const previous = process.env.QA_BROWSERS;
  process.env.QA_BROWSERS = browsers;
  try {
    return (await import(`../playwright.config.mjs?browsers=${browsers}`)).default;
  } finally {
    if (previous === undefined) delete process.env.QA_BROWSERS;
    else process.env.QA_BROWSERS = previous;
  }
};

test("a plain run stays on desktop Chromium", async () => {
  const { projects } = await load("");
  assert.deepEqual(projects.map((project) => project.name), ["chromium"]);
});

test("every project runs the engine it is named for", async () => {
  const { projects } = await load("all");
  const engines = Object.fromEntries(projects.map((p) => [p.name, [p.use.browserName, p.metadata.engine]]));
  assert.deepEqual(engines, {
    chromium: ["chromium", "chromium"],
    firefox: ["firefox", "firefox"],
    webkit: ["webkit", "webkit"],
    "mobile-chromium": ["chromium", "chromium"],
    "mobile-webkit": ["webkit", "webkit"],
  });
  // Chromium switches and binaries break the other engines.
  for (const project of projects.filter((p) => p.use.browserName !== "chromium")) {
    assert.deepEqual(project.use.launchOptions, {}, project.name);
  }
});

test("certificate errors are only ignored for a local server", async () => {
  const saved = { flag: process.env.QA_IGNORE_HTTPS_ERRORS, url: process.env.QA_BASE_URL };
  const ignores = async (url, run) => {
    process.env.QA_IGNORE_HTTPS_ERRORS = "1";
    process.env.QA_BASE_URL = url;
    return (await load(run)).use.ignoreHTTPSErrors;
  };
  try {
    assert.equal(await ignores("https://example.com", "firefox"), false);
    assert.equal(await ignores("https://localhost:3443", "webkit"), true);
  } finally {
    for (const [name, value] of [["QA_IGNORE_HTTPS_ERRORS", saved.flag], ["QA_BASE_URL", saved.url]]) {
      if (value === undefined) delete process.env[name];
      else process.env[name] = value;
    }
  }
});

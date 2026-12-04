import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";

// Loads playwright.config.mjs in a fresh process with the given environment.
function loadConfig(env) {
  return spawnSync(
    process.execPath,
    ["--input-type=module", "-e", "const { default: c } = await import('./playwright.config.mjs'); console.log(c.use.baseURL);"],
    { cwd: new URL("..", import.meta.url), encoding: "utf8", env: { ...process.env, QA_ALLOW_PRODUCTION: "", ...env } },
  );
}

test("the browser suite refuses the production site unless explicitly allowed", () => {
  for (const url of ["https://www.abwebstudio.com.au", "https://abwebstudio.com.au/"]) {
    const run = loadConfig({ QA_BASE_URL: url });
    assert.notEqual(run.status, 0, url);
    assert.match(run.stderr, /is the production site/, url);
  }
  const allowed = loadConfig({ QA_BASE_URL: "https://www.abwebstudio.com.au", QA_ALLOW_PRODUCTION: "1" });
  assert.equal(allowed.status, 0, allowed.stderr);
  assert.equal(allowed.stdout.trim(), "https://www.abwebstudio.com.au");
});

test("local and preview servers still load as before", () => {
  const local = loadConfig({ QA_BASE_URL: "" });
  assert.equal(local.status, 0, local.stderr);
  assert.equal(local.stdout.trim(), "http://127.0.0.1:3100");
  for (const url of ["http://127.0.0.1:3300", "https://ab-digital-solutions-git-feat-x.vercel.app", "https://notabwebstudio.com.au"]) {
    const run = loadConfig({ QA_BASE_URL: url });
    assert.equal(run.status, 0, `${url}: ${run.stderr}`);
    assert.equal(run.stdout.trim(), url);
  }
});

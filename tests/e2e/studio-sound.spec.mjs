import { expect, test } from "@playwright/test";

const STORAGE_KEY = "ab-studio-sound-v1";
const soundToggle = (page) => page.getByRole("group", { name: "Sound" }).getByRole("button");
const entrySound = (page) => page.locator("[data-entry-sound]");

test("first visit starts muted with a visible sound choice, and nothing is saved until the visitor chooses", async ({ page }) => {
  await page.goto("/studio");
  await expect(entrySound(page)).toBeVisible();
  await expect(entrySound(page)).toContainText("Sound is off.");
  const choice = page.getByRole("button", { name: "Turn sound on" });
  await expect(choice).toBeVisible();
  await expect(soundToggle(page)).toHaveAttribute("aria-pressed", "false");
  expect(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY)).toBeNull();

  await choice.click();
  await expect(page.getByRole("button", { name: "Turn sound off" })).toBeVisible();
  await expect(soundToggle(page)).toHaveAttribute("aria-pressed", "true");
  expect(JSON.parse(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY))).toMatchObject({ enabled: true });
});

test("an explicit saved choice is honoured on return", async ({ page }) => {
  await page.addInitScript((key) => localStorage.setItem(key, JSON.stringify({ enabled: true, volume: 0.5 })), STORAGE_KEY);
  await page.goto("/studio");
  await expect(entrySound(page)).toContainText("Sound is on.");
  await expect(soundToggle(page)).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Turn sound off" }).click();
  await expect(soundToggle(page)).toHaveAttribute("aria-pressed", "false");
  expect(JSON.parse(await page.evaluate((key) => localStorage.getItem(key), STORAGE_KEY))).toMatchObject({ enabled: false, volume: 0.5 });
});

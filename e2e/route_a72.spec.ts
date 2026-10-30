import { expect, test } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";
import { mkdir, writeFile } from "node:fs/promises";

const JOURNEY_TIMEOUT_MS = 120_000;
test.beforeEach(resetTripState);
test.afterEach(resetTripState);

test("shares the shorter path after save and reload, and keeps recorded progress on it", async ({ page, browser }, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  await loginViaKeypad(page, "Patryk");
  await page.goto("/?tab=road-trip");
  await expect(page.getByTestId("trip-connection")).toHaveText("Original path via Hermsdorfer Kreuz");
  await page.getByRole("button", { name: "Trip settings", exact: true }).click();
  const settings = page.locator("#trip-settings-panel");
  await settings.getByRole("combobox", { name: "German connection", exact: true }).selectOption("a72");
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(settings.getByRole("status")).toHaveText("Settings saved.");
  await page.reload();
  await expect(page.getByTestId("trip-connection")).toHaveText("A72 via Chemnitz / Hof");
  await expect(page.getByTestId("trip-km-progress")).toHaveText("0 / 2,726 km");
  await page.getByRole("button", { name: "We're at Sieradz", exact: true }).click();
  await expect(page.getByText("0 check-ins waiting to sync", { exact: true })).toBeVisible();
  await expect(page.getByTestId("trip-km-progress")).toHaveText("225 / 2,726 km");
  const partnerContext = await browser.newContext();
  try {
    const partner = await partnerContext.newPage();
    await loginViaKeypad(partner, "Marlena");
    await partner.goto("/?tab=road-trip");
    await expect(partner.getByTestId("trip-connection")).toHaveText("A72 via Chemnitz / Hof");
    await expect(partner.getByTestId("trip-km-progress")).toHaveText("225 / 2,726 km");
    await partner.getByRole("button", { name: "Trip settings", exact: true }).click();
    const partnerSettings = partner.locator("#trip-settings-panel");
    await partnerSettings.getByRole("combobox", { name: "German connection", exact: true }).selectOption("hermsdorf");
    await partnerSettings.getByRole("button", { name: "Save settings", exact: true }).click();
    await expect(partnerSettings.getByRole("alert")).toContainText("Keep the original German connection");
    await partner.reload();
    await expect(partner.getByTestId("trip-km-progress")).toHaveText("225 / 2,726 km");
  } finally { await partnerContext.close(); }
  const evidence = process.env.A72_BROWSER_EVIDENCE === "1" ? ".scratch/adjustable-road-trip-next/evidence/64/browser" : testInfo.outputPath("browser");
  await mkdir(evidence, { recursive: true });
  const observations = [];
  for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
    await page.setViewportSize(viewport);
    for (const language of ["en", "pl"]) {
      await page.evaluate(value => localStorage.setItem("vlc_lang_pref", value), language);
      await page.reload();
      await expect(page.getByTestId("trip-connection")).toContainText("A72");
      await page.getByTestId("trip-header").scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${evidence}/route-${viewport.width}-${language}.png` });
      await page.getByRole("button", { name: language === "en" ? "Trip settings" : "Ustawienia podróży", exact: true }).click();
      const select = settings.getByRole("combobox", { name: language === "en" ? "German connection" : "Połączenie w Niemczech", exact: true });
      const box = await select.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
      await select.scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${evidence}/settings-${viewport.width}-${language}.png` });
      observations.push({ viewport, language, connectionControl: box, progress: await page.getByTestId("trip-km-progress").innerText() });
      await page.getByRole("button", { name: language === "en" ? "Pocket Card (A4)" : "Karta Kieszonkowa (A4)", exact: true }).click();
      await expect(page.getByRole("dialog")).toContainText("S8: A72 via Chemnitz / Hof");
      await page.screenshot({ path: `${evidence}/pocket-${viewport.width}-${language}.png` });
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: language === "en" ? "Emergency Dossier (A4)" : "Raport Awaryjny (A4)", exact: true }).click();
      await expect(page.getByTestId("emergency-dossier")).toContainText("S8: A72 via Chemnitz / Hof");
      await page.screenshot({ path: `${evidence}/dossier-${viewport.width}-${language}.png` });
      await page.keyboard.press("Escape");
    }
  }
  expect(errors).toEqual([]);
  await writeFile(`${evidence}/observations.json`, JSON.stringify({ browser: "standalone Playwright Chromium", observations, errors }, null, 2));
});

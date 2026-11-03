import { expect, test } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";
import { mkdir, writeFile } from "node:fs/promises";
import { createClient } from "@libsql/client";
import path from "node:path";

const JOURNEY_TIMEOUT_MS = 120_000;
const BATCH_BROWSER_EVIDENCE_DIR = ".scratch/adjustable-road-trip-next/evidence/64/browser-r2-final";
const browserErrors: string[] = [];
test.beforeEach(async ({ page }) => {
  browserErrors.length = 0;
  page.on("pageerror", error => browserErrors.push(error.message));
  page.on("console", message => { if (message.type() === "error") browserErrors.push(message.text()); });
  await resetTripState();
});
test.afterEach(async () => {
  try { expect(browserErrors).toEqual([]); }
  finally { await resetTripState(); }
});

test("automatically adopts A72 for an empty existing trip and announces recalculated times", async ({ page, browser }, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  const database = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}` });
  try { await database.execute("UPDATE trip_plan SET german_connection = NULL"); }
  finally { database.close(); }
  await loginViaKeypad(page, "Patryk");
  await expect(page.getByRole("region", { name: "Notifications" })).toContainText("The A72 is now used. Check the trip times.");
  await expect(page.getByTestId("active-route-km")).toContainText("2,726 km");
  const evidence = process.env.A72_BROWSER_EVIDENCE === "1" ? BATCH_BROWSER_EVIDENCE_DIR : testInfo.outputPath("browser");
  await mkdir(evidence, { recursive: true });
  await page.screenshot({ path: `${evidence}/automatic-upgrade.png` });
  await page.goto("/?tab=road-trip");
  await expect(page.getByTestId("trip-connection")).toHaveText("A72 via Chemnitz / Hof");
  await expect(page.getByTestId("trip-km-progress")).toHaveText("0 / 2,726 km");
  const partnerContext = await browser.newContext();
  try {
    const partner = await partnerContext.newPage();
    await loginViaKeypad(partner, "Marlena");
    await partner.goto("/?tab=road-trip");
    await expect(partner.getByTestId("trip-connection")).toHaveText("A72 via Chemnitz / Hof");
  } finally { await partnerContext.close(); }
  await writeFile(`${evidence}/automatic-upgrade.json`, JSON.stringify({ isAutomatic: true, hasPartnerVisibility: true, errors: browserErrors }, null, 2));
});

test("keeps the original path while an older local check-in waits to sync", async ({ page }, testInfo) => {
  const database = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}` });
  try { await database.execute("UPDATE trip_plan SET german_connection = NULL"); }
  finally { database.close(); }
  await page.addInitScript(() => {
    localStorage.setItem("vlc-checkins-v1", JSON.stringify([{ id: "legacy-64", routeKey: "R1:PL_S8_A4",
      input: { source: "tap", nodeId: "de-hermsdorfer-kreuz", kmFromStart: 791.6, at: "2026-11-03T16:00:00Z" } }]));
  });
  await loginViaKeypad(page, "Patryk");
  await expect(page.getByTestId("active-route-km")).toContainText("2,767 km");
  await page.locator("header").getByRole("button", { name: "Settings", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("2,767 km");
  await page.keyboard.press("Escape");
  await page.goto("/?tab=road-trip");
  await expect(page.getByTestId("trip-connection")).toHaveText("Original road via Hermsdorfer Kreuz");
  await expect(page.getByText("Position updates waiting to send: 0", { exact: true })).toBeVisible();
  await expect(page.getByTestId("trip-km-progress")).toHaveText("792 / 2,767 km");
  const evidence = process.env.A72_BROWSER_EVIDENCE === "1" ? BATCH_BROWSER_EVIDENCE_DIR : testInfo.outputPath("browser");
  await mkdir(evidence, { recursive: true });
  await page.screenshot({ path: `${evidence}/legacy-queue-preserved.png` });
  await writeFile(`${evidence}/legacy-queue.json`, JSON.stringify({ progress: "792 / 2,767 km", hasOriginalConnection: true, errors: browserErrors }, null, 2));
});

test("shares the shorter path after save and reload, and keeps recorded progress on it", async ({ page, browser }, testInfo) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await loginViaKeypad(page, "Patryk");
  await page.goto("/?tab=road-trip");
  await expect(page.getByTestId("trip-connection")).toHaveText("Original road via Hermsdorfer Kreuz");
  await page.getByRole("button", { name: "Trip settings", exact: true }).click();
  const settings = page.locator("#trip-settings-panel");
  await settings.getByRole("combobox", { name: "Road through Germany", exact: true }).selectOption("a72");
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(settings.getByRole("status")).toHaveText("Settings saved.");
  await page.reload();
  await expect(page.getByTestId("trip-connection")).toHaveText("A72 via Chemnitz / Hof");
  await expect(page.getByTestId("trip-km-progress")).toHaveText("0 / 2,726 km");
  await page.getByRole("button", { name: "We're at Sieradz", exact: true }).click();
  await expect(page.getByText("Position updates waiting to send: 0", { exact: true })).toBeVisible();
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
    await partnerSettings.getByRole("combobox", { name: "Road through Germany", exact: true }).selectOption("hermsdorf");
    await partnerSettings.getByRole("button", { name: "Save settings", exact: true }).click();
    await expect(partnerSettings.getByRole("alert")).toContainText("Keep the original road through Germany");
    await partner.reload();
    await expect(partner.getByTestId("trip-km-progress")).toHaveText("225 / 2,726 km");
  } finally { await partnerContext.close(); }
  const evidence = process.env.A72_BROWSER_EVIDENCE === "1" ? BATCH_BROWSER_EVIDENCE_DIR : testInfo.outputPath("browser");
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
      const select = settings.getByRole("combobox", { name: language === "en" ? "Road through Germany" : "Droga przez Niemcy", exact: true });
      const box = await select.boundingBox();
      expect(box?.height).toBeGreaterThanOrEqual(44);
      expect(box?.width).toBeGreaterThanOrEqual(44);
      await select.scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${evidence}/settings-${viewport.width}-${language}.png` });
      observations.push({ viewport, language, connectionControl: box, progress: await page.getByTestId("trip-km-progress").innerText() });
      await page.getByRole("button", { name: language === "en" ? "Pocket card (A4)" : "Karta podręczna (A4)", exact: true }).click();
      await expect(page.getByRole("dialog")).toContainText(language === "en" ? "Road through Germany: A72 via Chemnitz / Hof" : "Droga przez Niemcy: A72 przez Chemnitz / Hof");
      await page.screenshot({ path: `${evidence}/pocket-${viewport.width}-${language}.png` });
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: language === "en" ? "Emergency information (A4)" : "Informacje awaryjne (A4)", exact: true }).click();
      await expect(page.getByTestId("emergency-dossier")).toContainText(language === "en" ? "Road through Germany: A72 via Chemnitz / Hof" : "Droga przez Niemcy: A72 przez Chemnitz / Hof");
      await page.screenshot({ path: `${evidence}/dossier-${viewport.width}-${language}.png` });
      await page.keyboard.press("Escape");
    }
  }
  expect(browserErrors).toEqual([]);
  await writeFile(`${evidence}/observations.json`, JSON.stringify({ browser: "standalone Playwright Chromium", observations, errors: browserErrors }, null, 2));
});

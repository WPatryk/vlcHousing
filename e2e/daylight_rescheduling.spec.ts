import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";
import { mkdir, writeFile } from "node:fs/promises";
import { createClient } from "@libsql/client";
import path from "node:path";

const BUSY_TIMEOUT_MS = 5000;

test.afterEach(async ({ page }) => {
  await page.close();
  await resetTripState();
  const database = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}` });
  try {
    await database.execute(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
    await database.execute("UPDATE trip_plan SET darkness = 'warn', pinned_anchors = 'arrival,days', departure_at = '2026-11-03T07:00:00+01:00', arrival_at = '2026-11-06T15:00:00+01:00', days = 4, scheduled_arrival_at = '2026-11-06T14:22:00+01:00', slack_minutes = 38");
  } finally {
    database.close();
  }
  await resetTripState();
});

test("daylight-only settings explain waits and impossible pins in both languages and sizes", async ({ page }, testInfo) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", error => errors.push(error.message));
  const evidence = process.env.D12_BROWSER_EVIDENCE === "1" ? ".scratch/roadmap-trip-planner/evidence/41-forbid/browser" : testInfo.outputPath("browser");
  await mkdir(evidence, { recursive: true });
  await resetTripState();
  await loginViaKeypad(page, "Patryk");
  await page.goto("/?tab=road-trip");
  await page.getByRole("button", { name: "Trip settings", exact: true }).click();
  const settings = page.locator("#trip-settings-panel");
  await settings.getByLabel("Driving in the dark").selectOption("forbid");
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(settings.getByRole("status")).toHaveText("Settings saved.");
  await expect(page.getByTestId("plan-day-2")).toContainText("Wait for daylight until 07:02");
  const measurements = [];
  for (const width of [1440, 390]) {
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    for (const language of ["en", "pl"]) {
      await page.evaluate(value => localStorage.setItem("vlc_lang_pref", value), language);
      await page.reload();
      const day = page.getByTestId("plan-day-2");
      await expect(day).toContainText(language === "en" ? "Wait for daylight until 07:02" : "Poczekaj na światło dzienne do 07:02");
      await day.scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${evidence}/daylight-${width}-${language}.png` });
      await page.getByRole("button", { name: language === "en" ? "Trip settings" : "Ustawienia podróży", exact: true }).click();
      await expect(settings).toBeVisible();
      const controls = await settings.locator("input, select, button").evaluateAll(elements => elements.map(element => {
        const rect = element.getBoundingClientRect();
        return { tag: element.tagName, width: rect.width, height: rect.height };
      }));
      for (const control of controls) {
        expect(control.width).toBeGreaterThanOrEqual(44);
        expect(control.height).toBeGreaterThanOrEqual(44);
      }
      measurements.push({ width, language, controls });
      await page.getByRole("button", { name: language === "en" ? "Emergency information (A4)" : "Informacje awaryjne (A4)", exact: true }).click();
      await expect(page.getByTestId("emergency-dossier").locator('time[datetime="2026-11-06T14:50:26.296+01:00"]').first()).toBeVisible();
      await page.pdf({ path: `${evidence}/dossier-${width}-${language}.pdf`, format: "A4", printBackground: true });
      await page.keyboard.press("Escape");
    }
  }
  await page.evaluate(() => localStorage.setItem("vlc_lang_pref", "en"));
  await page.reload();
  await page.getByRole("button", { name: "Trip settings", exact: true }).click();
  await settings.getByLabel("Departure date and time", { exact: true }).fill("2026-11-03T05:00:00+01:00");
  await settings.getByRole("button", { name: "Keep days fixed", exact: true }).click();
  await settings.getByRole("button", { name: "Keep departure fixed", exact: true }).click();
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(settings.getByRole("status")).toHaveText("Settings saved.");
  await expect(page.getByRole("region", { name: "Day-by-day plan" })).toContainText("Does not fit these driving limits");
  await page.screenshot({ path: `${evidence}/impossible-pins.png` });
  await settings.getByRole("button", { name: "Keep departure fixed", exact: true }).click();
  await settings.getByRole("button", { name: "Keep days fixed", exact: true }).click();
  await settings.getByLabel("Driving in the dark").selectOption("warn");
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(settings.getByRole("status")).toHaveText("Settings saved.");
  await writeFile(`${evidence}/touch-targets.json`, JSON.stringify(measurements, null, 2));
  expect(errors).toEqual([]);
});

test("a nighttime check-in keeps route progress and waits for daylight", async ({ page }) => {
  const errors: string[] = [];
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", error => errors.push(error.message));
  await resetTripState();
  await page.clock.setFixedTime(new Date("2026-11-04T01:00:00+01:00"));
  await loginViaKeypad(page, "Patryk");
  await page.goto("/?tab=road-trip");
  await page.getByRole("button", { name: "Trip settings", exact: true }).click();
  const settings = page.locator("#trip-settings-panel");
  await settings.getByLabel("Driving in the dark").selectOption("forbid");
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(settings.getByRole("status")).toHaveText("Settings saved.");
  await page.getByRole("button", { name: "We're at Wrocław", exact: true }).click();
  await page.getByRole("button", { name: "We're at Dresden", exact: true }).click();
  await expect(page.getByTestId("trip-km-progress")).toHaveText("647 / 2,767 km");
  await expect(page.getByTestId("plan-day-2")).toContainText("Wait for daylight until 07:02");
  await expect(page.getByTestId("plan-day-2")).not.toContainText("before sunrise");
  await expect(page.getByTestId("replan-banner")).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("trip-km-progress")).toHaveText("647 / 2,767 km");
  expect(errors).toEqual([]);
});

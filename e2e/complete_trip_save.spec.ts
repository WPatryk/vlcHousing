import { test, expect, type Locator } from "@playwright/test";
import { createClient } from "@libsql/client";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";
import { translations } from "../src/lib/i18n/translations";

const JOURNEY_TIMEOUT_MS = 180_000;
const DATABASE_LOCK_TIMEOUT_MS = 5000;
const MIN_CONTROL_SIZE_PX = 44;
const evidence = ".scratch/adjustable-road-trip-final/evidence/66/browser";

async function getControlSize(control: Locator) {
  const bounds = await control.boundingBox();
  if (!bounds) throw new Error("Expected a visible control");
  expect(bounds.height).toBeGreaterThanOrEqual(MIN_CONTROL_SIZE_PX);
  expect(bounds.width).toBeGreaterThanOrEqual(MIN_CONTROL_SIZE_PX);
  return bounds;
}

test.afterEach(async ({ page }) => {
  await page.close();
  await resetTripState();
  const database = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}`, timeout: DATABASE_LOCK_TIMEOUT_MS });
  try { await database.execute("UPDATE trip_plan SET hotel_night_rate_eur = 100, main_break_minutes = 60"); }
  finally { database.close(); }
});

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  for (const language of ["en", "pl"] as const) {
    test(`keeps complete saves, undo and outdated screens safe at ${viewport.width} in ${language}`, async ({ page, browser, context }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      await resetTripState();
      await page.setViewportSize(viewport);
      await context.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
      const copy = translations[language];
      const errors: string[] = [];
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      page.on("pageerror", error => errors.push(error.message));
      await loginViaKeypad(page, "Patryk");
      await page.goto("/?tab=road-trip");
      await page.getByRole("button", { name: copy.roadTrip.tripSettingsBtn, exact: true }).click();
      const settings = page.locator("#trip-settings-panel");
      const partnerContext = await browser.newContext({ viewport });
      try {
        await partnerContext.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
        const partner = await partnerContext.newPage();
        partner.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
        partner.on("pageerror", error => errors.push(error.message));
        await loginViaKeypad(partner, "Marlena");
        await partner.goto("/?tab=road-trip");
        await partner.getByRole("button", { name: copy.roadTrip.tripSettingsBtn, exact: true }).click();
        const partnerSettings = partner.locator("#trip-settings-panel");
        await expect(partnerSettings.getByLabel(copy.routeCosts.hotelRate)).toHaveValue("100");
        await settings.getByLabel(copy.routeCosts.hotelRate).fill("125");
        const saveBox = await getControlSize(settings.getByRole("button", { name: copy.routeCosts.save, exact: true }));
        const hotelRateBox = await getControlSize(settings.getByLabel(copy.routeCosts.hotelRate));
        await settings.getByRole("button", { name: copy.routeCosts.save, exact: true }).click();
        await expect(settings.getByRole("status")).toHaveText(copy.routeCosts.saved);
        await partnerSettings.getByLabel(copy.routeCosts.hotelRate).fill("135");
        await partnerSettings.getByRole("button", { name: copy.routeCosts.save, exact: true }).click();
        await expect(partnerSettings.getByRole("alert")).toHaveText(copy.tripSave.outdated);
        const reload = partnerSettings.getByRole("button", { name: copy.tripSave.reload });
        const reloadBox = await getControlSize(reload);
        await mkdir(evidence, { recursive: true });
        await reload.scrollIntoViewIfNeeded();
        await partner.screenshot({ path: `${evidence}/outdated-${viewport.width}-${language}.png` });
        await reload.click();
        await partner.getByRole("button", { name: copy.roadTrip.tripSettingsBtn, exact: true }).click();
        await expect(partnerSettings.getByLabel(copy.routeCosts.hotelRate)).toHaveValue("125");
        await partnerSettings.getByLabel(copy.routeCosts.hotelRate).scrollIntoViewIfNeeded();
        await partner.screenshot({ path: `${evidence}/reloaded-${viewport.width}-${language}.png` });
        await partnerContext.setOffline(true);
        await partnerSettings.getByLabel(copy.routeCosts.hotelRate).fill("145");
        await partnerSettings.getByRole("button", { name: copy.routeCosts.save, exact: true }).click();
        await expect(partnerSettings.getByRole("alert")).toHaveText(copy.tripSave.offline);
        await partnerContext.setOffline(false);
        await partner.reload();
        await partner.getByRole("button", { name: copy.roadTrip.tripSettingsBtn, exact: true }).click();
        await expect(partnerSettings.getByLabel(copy.routeCosts.hotelRate)).toHaveValue("125");

        await page.clock.setFixedTime(new Date("2026-11-04T10:00:00+01:00"));
        await page.reload();
        await page.getByRole("button", { name: copy.whereAreWe.atCheckpoint.replace("{place}", "Wrocław"), exact: true }).click();
        const option = page.getByTestId("replan-option-change_unlocked_stay").filter({ hasText: "Mulhouse" });
        const apply = option.getByRole("button", { name: copy.roadTrip.replanApply, exact: true });
        const applyBox = await getControlSize(apply);
        const failureDatabase = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}`, timeout: DATABASE_LOCK_TIMEOUT_MS });
        try {
          await failureDatabase.execute("CREATE TRIGGER fail_complete_trip BEFORE INSERT ON trip_overnight_stays BEGIN SELECT RAISE(ABORT, 'Synthetic interrupted save'); END");
          await apply.click();
          await expect(page.getByTestId("replan-banner").getByRole("alert")).toHaveText(copy.roadTrip.replanFailed);
          await expect(page.getByTestId("plan-day-2")).toContainText("Karlsruhe");
          await page.getByTestId("replan-banner").getByRole("alert").evaluate(element => element.scrollIntoView({ block: "center" }));
          await page.screenshot({ path: `${evidence}/failed-${viewport.width}-${language}.png` });
        } finally {
          await failureDatabase.execute("DROP TRIGGER IF EXISTS fail_complete_trip");
          failureDatabase.close();
        }
        await apply.click();
        await expect(page.getByTestId("plan-day-2-lock")).toHaveText(copy.roadTrip.stayHeld);
        const undo = page.getByRole("region", { name: copy.shared.notifications }).getByRole("button", { name: copy.roadTrip.replanUndo, exact: true });
        const undoBox = await getControlSize(undo);
        await undo.click();
        await expect(page.getByTestId("previous-plan").getByRole("heading", { name: copy.previousPlan.title, exact: true })).toBeFocused();
        await page.getByTestId("previous-plan").getByRole("button", { name: copy.previousPlan.restore, exact: true }).click();
        await expect(page.getByTestId("plan-day-2")).toContainText("Karlsruhe");
        await apply.click();
        await expect(page.getByTestId("plan-day-2-lock")).toHaveText(copy.roadTrip.stayHeld);
        await page.getByTestId("plan-day-2").scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${evidence}/applied-${viewport.width}-${language}.png` });
        await page.reload();
        await expect(page.getByTestId("plan-day-2")).toContainText("Mulhouse");
        await partner.reload();
        await expect(partner.getByTestId("plan-day-2-lock")).toHaveText(copy.roadTrip.stayHeld);
        await expect(partner.getByTestId("plan-day-2")).toContainText("Mulhouse");
        await page.getByRole("button", { name: copy.roadTrip.tripSettingsBtn, exact: true }).click();
        await settings.getByLabel(copy.routeCosts.hotelRate).fill("155");
        await page.getByTestId("plan-day-2").getByRole("button", { name: copy.roadTrip.releaseStop, exact: true }).click();
        await expect(page.getByTestId("plan-day-2").getByRole("button", { name: copy.roadTrip.releaseStop, exact: true })).toHaveCount(0);
        await expect(settings.getByLabel(copy.routeCosts.hotelRate)).toHaveValue("125");
        await settings.getByLabel(copy.routeCosts.hotelRate).fill("130");
        await settings.getByRole("button", { name: copy.routeCosts.save, exact: true }).click();
        await expect(settings.getByRole("status")).toHaveText(copy.routeCosts.saved);
        const night = page.getByTestId("overnight-1");
        await expect(night.getByLabel(copy.transitHotels.nightRate)).toHaveValue("130");
        await night.getByLabel(copy.transitHotels.hotelName).fill("R2 journey hotel");
        await night.getByLabel(copy.transitHotels.address, { exact: true }).fill("1 Journey Street");
        await night.getByRole("button", { name: copy.transitHotels.lock, exact: true }).click();
        await expect(night.getByRole("status")).toHaveText(copy.transitHotels.locked);
        await night.evaluate(element => element.scrollIntoView({ block: "center" }));
        await page.screenshot({ path: `${evidence}/r2-booked-${viewport.width}-${language}.png` });
        expect(errors).toEqual([]);
        await writeFile(`${evidence}/observations-${viewport.width}-${language}.json`, JSON.stringify({ viewport, language, reloadBox, applyBox, saveBox, hotelRateBox, undoBox, errors, hasReloadAndPartnerVisibility: true, hasUndo: true, hasOfflineRejection: true, hasFailedSaveRejection: true }, null, 2));
      } finally { await partnerContext.close(); }
    });
  }
}

test("explains offline setup in both languages and screen sizes", async ({ page, context }) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  const database = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}`, timeout: DATABASE_LOCK_TIMEOUT_MS });
  const before = await database.execute("SELECT setup_core_completed FROM relocation_profile");
  try {
    await database.execute("UPDATE relocation_profile SET setup_core_completed = 0");
    await loginViaKeypad(page, "Patryk");
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      await page.setViewportSize(viewport);
      for (const language of ["en", "pl"] as const) {
        await page.evaluate(value => localStorage.setItem("vlc_lang_pref", value), language);
        await page.reload();
        await page.getByRole("button", { name: language === "pl" ? "Zaplanuj przeprowadzkę" : "Set up your move", exact: true }).click();
        const dialog = page.getByRole("dialog");
        const save = dialog.getByRole("button", { name: language === "pl" ? "Zaplanuj przeprowadzkę" : "Set up your move", exact: true });
        await expect(save).toBeVisible();
        await context.setOffline(true);
        await save.click();
        await expect(dialog.getByRole("alert")).toHaveText(translations[language].tripSave.offline);
        await mkdir(evidence, { recursive: true });
        await page.screenshot({ path: `${evidence}/r2-setup-offline-${viewport.width}-${language}.png` });
        await context.setOffline(false);
      }
    }
  } finally {
    await context.setOffline(false);
    await database.execute({ sql: "UPDATE relocation_profile SET setup_core_completed = ?", args: [before.rows[0].setup_core_completed] });
    database.close();
  }
});

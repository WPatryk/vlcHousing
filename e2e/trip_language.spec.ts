import { test, expect, type Locator, type Page } from "@playwright/test";
import fs from "node:fs";
import path from "node:path";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace } from "./helpers/navigation";
import { resetTripState } from "./helpers/trip_state";
import { translations } from "../src/lib/i18n/translations";

test.use({ serviceWorkers: "block" });
test.describe.configure({ mode: "serial" });

const EVIDENCE = path.resolve(".scratch/plain-language-en-pl/evidence/81/repair-gemini-1/browser");
const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
const MIN_TOUCH_SIZE_PX = 44;
const JOURNEY_TIMEOUT_MS = 180_000;
const BEFORE_DEPARTURE = new Date("2026-11-01T10:00:00+01:00");
const TITLES = { en: "Road trip: Warsaw to Valencia", pl: "Podróż samochodem: Warszawa – Walencja" };
const OFFLINE_REFUSALS = { en: "Trip changes need an internet connection. Nothing was saved or queued.", pl: "Zmiany podróży wymagają internetu. Niczego nie zapisano ani nie dodano do kolejki." };
const ISO_INSTANT = /\d{4}-\d\d-\d\dT\d\d:\d\d/;

const ROAD_CONTROLS = "button, a, select, input:not([type=checkbox]):not([type=range])";
const CARGO_CONTROLS = "button, a, select, input, textarea";

async function smallControls(controls: Locator) {
  return controls.evaluateAll(elements => elements.map(element => {
    const box = element.getBoundingClientRect();
    return { label: element.getAttribute("aria-label") ?? element.textContent?.trim().slice(0, 60), width: Math.round(box.width), height: Math.round(box.height) };
  }).filter(control => control.width > 0 && control.height > 0 && (control.width < 44 || control.height < 44)));
}

async function expectNoSideScroll(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
}

for (const language of ["en", "pl"] as const) {
  for (const viewport of VIEWPORTS) {
    test(`road trip and packing read in ${language} at ${viewport.width}px`, async ({ page, context }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      const copy = translations[language];
      const prefix = `${language}-${viewport.width}`;
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      await resetTripState();
      await page.setViewportSize(viewport);
      await page.clock.install({ time: BEFORE_DEPARTURE });
      await page.goto("/login");
      await page.getByRole("button", { name: language === "pl" ? "Polski" : "English", exact: true }).click();
      await loginViaKeypad(page);
      await page.goto("/?tab=road-trip");
      const header = page.getByTestId("trip-header");
      await expect(header.getByRole("heading", { name: TITLES[language] })).toBeVisible();
      await expectNoSideScroll(page);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-header.png`), animations: "disabled" });

      const tonight = page.getByTestId("tonight-stop");
      await tonight.getByRole("button", { pressed: false }).first().click();
      await expect(page.getByTestId("tonight-preview")).not.toContainText(ISO_INSTANT);
      await page.getByTestId("tonight-preview").screenshot({ path: path.join(EVIDENCE, `${prefix}-tonight-preview.png`), animations: "disabled" });

      await page.getByRole("button", { name: copy.drivingAllowance.title }).click();
      await expect(page.getByTestId("allowance-form").getByTestId("allowance-preview")).toBeVisible();
      await page.getByTestId("allowance-form").screenshot({ path: path.join(EVIDENCE, `${prefix}-driving-hours.png`), animations: "disabled" });
      await page.getByTestId("departure-form").screenshot({ path: path.join(EVIDENCE, `${prefix}-departure-time.png`), animations: "disabled" });

      const position = page.getByRole("region", { name: copy.whereAreWe.title });
      await position.screenshot({ path: path.join(EVIDENCE, `${prefix}-position.png`), animations: "disabled" });

      const hotels = page.getByRole("region", { name: copy.transitHotels.vaultTitle });
      await expect(hotels.getByTestId("overnight-1")).toBeVisible();
      await hotels.screenshot({ path: path.join(EVIDENCE, `${prefix}-hotels.png`), animations: "disabled" });

      const breakdown = page.getByRole("heading", { name: copy.roadEmergencyProtocols.cardTitle }).locator("xpath=ancestor::div[contains(@class,'rounded-3xl')][1]");
      await breakdown.screenshot({ path: path.join(EVIDENCE, `${prefix}-breakdown.png`), animations: "disabled" });
      const numbers = page.getByRole("heading", { name: copy.emergencyNumbers.title }).locator("xpath=ancestor::div[contains(@class,'rounded-3xl')][1]");
      await numbers.screenshot({ path: path.join(EVIDENCE, `${prefix}-emergency-numbers.png`), animations: "disabled" });
      const expenses = page.getByRole("heading", { name: copy.transitExpense.title }).locator("xpath=ancestor::div[contains(@class,'rounded-3xl')][1]");
      await expenses.screenshot({ path: path.join(EVIDENCE, `${prefix}-expenses.png`), animations: "disabled" });
      const packing = page.getByRole("heading", { name: copy.roadTransit.packingTitle }).locator("xpath=ancestor::div[contains(@class,'rounded-3xl')][1]");
      await packing.screenshot({ path: path.join(EVIDENCE, `${prefix}-equipment.png`), animations: "disabled" });

      await header.getByRole("button", { name: copy.roadTrip.tripSettingsBtn }).click();
      const settings = page.locator("#trip-settings-panel");
      await expect(settings).toBeVisible();
      await settings.screenshot({ path: path.join(EVIDENCE, `${prefix}-settings.png`), animations: "disabled" });
      await context.setOffline(true);
      await settings.getByRole("button", { name: copy.routeCosts.save }).click();
      await expect(settings.getByRole("alert")).toHaveText(OFFLINE_REFUSALS[language]);
      await settings.getByRole("alert").scrollIntoViewIfNeeded();
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-settings-offline.png`), animations: "disabled" });
      await context.setOffline(false);
      await expectNoSideScroll(page);

      const small = { settings: await smallControls(settings.locator(ROAD_CONTROLS)), position: await smallControls(position.locator(ROAD_CONTROLS)), hotels: await smallControls(hotels.locator(ROAD_CONTROLS)), breakdown: await smallControls(breakdown.locator(ROAD_CONTROLS)), expenses: await smallControls(expenses.locator(ROAD_CONTROLS)) };

      await switchWorkspace(page, "cargo");
      await expect(page.getByRole("heading", { name: copy.cargo.workspaceTitle })).toBeVisible();
      const cargo = page.getByRole("heading", { name: copy.cargo.workspaceTitle }).locator("xpath=ancestor::div[contains(@class,'space-y-6')][1]");
      const parcelTitle = `Carrier language ${prefix}`;
      await cargo.getByRole("button", { name: copy.cargo.addBoxBtn }).click();
      const form = cargo.locator("form");
      await form.locator("input[name=boxNumber]").fill(`LANG-${prefix}`);
      await form.locator("input[name=title]").fill(parcelTitle);
      await form.locator("select[name=channel]").selectOption("Courier Freight");
      await form.locator("select[name=carrierName]").selectOption("Other");
      await form.locator("input[name=weightKg]").fill("32");
      await form.locator("input[name=trackingCode]").fill("https://example.com/parcel/language");
      await form.getByRole("button", { name: copy.common.save, exact: true }).click();
      const parcel = cargo.getByRole("button").filter({ has: page.getByRole("heading", { name: parcelTitle, exact: true }) }).first();
      await expect(parcel).toBeVisible();
      await expect(parcel.getByRole("link")).toBeVisible();
      const cargoSmall = await smallControls(cargo.locator(CARGO_CONTROLS));
      const cargoControlCount = await cargo.locator(CARGO_CONTROLS).count();
      await parcel.screenshot({ path: path.join(EVIDENCE, `${prefix}-parcel.png`), animations: "disabled" });
      await parcel.getByTitle(copy.cargo.editBox).click();
      await expect(form.locator("input[name=weightKg]")).toHaveValue("32");
      const cargoFormSmall = await smallControls(form.locator("..").locator(CARGO_CONTROLS));
      await form.locator("..").screenshot({ path: path.join(EVIDENCE, `${prefix}-parcel-form.png`), animations: "disabled" });
      const expectedCarrier = language === "pl" ? "Inny przewoźnik" : "Other courier";
      const expectedHint = language === "pl"
        ? "Limit wagi dla wybranego przewoźnika: 31.5 kg (Inny przewoźnik)"
        : "Max weight limit for selected carrier: 31.5 kg (Other courier)";
      await expect(form.locator("..")).toContainText(expectedHint);
      await form.getByRole("button", { name: copy.common.cancel, exact: true }).click();
      await expect(parcel.getByRole("link", { name: expectedCarrier })).toHaveAttribute("href", "https://example.com/parcel/language");
      await expect(parcel).toContainText(`>31.5kg (${expectedCarrier})`);
      await expectNoSideScroll(page);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-packing.png`), fullPage: true, animations: "disabled" });

      fs.writeFileSync(path.join(EVIDENCE, `${prefix}-observations.json`), JSON.stringify({ smallControls: { ...small, cargo: cargoSmall, cargoForm: cargoFormSmall }, cargoControlCount, errors }, null, 2));
      expect(cargoControlCount).toBeGreaterThan(0);
      expect(cargoSmall).toEqual([]);
      expect(cargoFormSmall).toEqual([]);
      expect(small.settings).toEqual([]);
      expect(small.position).toEqual([]);
      expect(small.hotels).toEqual([]);
      expect(small.breakdown).toEqual([]);
      expect(small.expenses).toEqual([]);
      expect(errors).toEqual([]);
    });
  }
}

import { test, expect, type Locator, type Page } from "@playwright/test";
import { createClient, type Row } from "@libsql/client";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";
import { translations } from "../src/lib/i18n/translations";
import { computeSavedTrip, DEFAULT_TRIP_SETTINGS } from "../src/lib/calculators/trip_settings";

const JOURNEY_TIMEOUT_MS = 180_000;
const MIN_CONTROL_SIZE_PX = 44;
const DATABASE_LOCK_TIMEOUT_MS = 5000;
const SCREENSHOT_GAP_PX = 16;
const evidence = ".scratch/adjustable-road-trip-final/evidence/69/browser";
const columns = ["departure_at", "arrival_at", "days", "pinned_anchors", "scheduled_arrival_at", "slack_minutes", "german_connection", "day_driving_allowances", "day_departure_times", "plan_version"];
const BEFORE_DEPARTURE = new Date("2026-11-01T10:00:00+01:00");
let original: Row;
const database = () => createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}`, timeout: DATABASE_LOCK_TIMEOUT_MS });

test.beforeEach(async () => {
  await resetTripState();
  const client = database();
  try {
    original = (await client.execute("SELECT * FROM trip_plan")).rows[0];
    const plan = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"], germanConnection: "hermsdorf" }, []);
    await client.execute({ sql: `UPDATE trip_plan SET ${columns.map(column => `${column} = ?`).join(", ")}`, args: [
      plan.departureAt, plan.arrivalAt, plan.days, plan.pinnedAnchors.join(","), plan.scheduledArrivalAt, plan.slackMinutes, "hermsdorf", null, null, 0,
    ] });
  } finally { client.close(); }
});

test.afterEach(async ({ page }) => {
  await page.close();
  const client = database();
  try { await client.execute({ sql: `UPDATE trip_plan SET ${columns.map(column => `${column} = ?`).join(", ")}`, args: columns.map(column => original[column]) }); }
  finally { client.close(); }
  await resetTripState();
});

async function getControlSize(control: Locator) {
  const bounds = await control.boundingBox();
  if (!bounds) throw new Error("Expected a visible control");
  expect(bounds.height).toBeGreaterThanOrEqual(MIN_CONTROL_SIZE_PX);
  expect(bounds.width).toBeGreaterThanOrEqual(MIN_CONTROL_SIZE_PX);
  return bounds;
}

async function capturePage(page: Page, area: Locator, path: string) {
  const top = await area.evaluate(element => element.getBoundingClientRect().top + window.scrollY);
  const headerHeight = await page.locator("header").evaluate(element => element.getBoundingClientRect().height);
  await page.evaluate(({ top, headerHeight, gap }) => window.scrollTo(0, top - headerHeight - gap), { top, headerHeight, gap: SCREENSHOT_GAP_PX });
  await page.screenshot({ path });
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  for (const language of ["en", "pl"] as const) {
    test(`chooses a town and shares tentative and booked hotel details at ${viewport.width} in ${language}`, async ({ page, browser, context }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      const copy = translations[language];
      const labels = copy.tonightStop;
      const errors: string[] = [];
      await page.setViewportSize(viewport);
      await page.clock.setFixedTime(BEFORE_DEPARTURE);
      await context.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      page.on("pageerror", error => errors.push(error.message));
      await loginViaKeypad(page, "Patryk");
      await page.goto("/?tab=road-trip");
      const panel = page.getByTestId("tonight-stop");
      await expect(panel).toContainText("Dresden");
      const progress = await page.getByTestId("trip-km-progress").textContent();
      await mkdir(evidence, { recursive: true });
      const prefix = `${evidence}/${viewport.width}-${language}`;
      await capturePage(page, panel, `${prefix}-candidates.png`);
      await panel.getByLabel(labels.mode).selectOption("hours");
      await panel.getByLabel(labels.hours).fill("0.05");
      await expect(panel).toContainText(labels.none);
      await capturePage(page, panel, `${prefix}-nothing-fits.png`);
      await panel.getByLabel(labels.hours).fill("7");
      await panel.getByRole("button", { name: "Dresden", exact: true }).click();
      await expect(page.getByTestId("tonight-preview")).toContainText(language === "pl" ? "pt., 6 lis" : "Fri 6 Nov");
      await expect(page.getByTestId("trip-km-progress")).toHaveText(progress!);
      const search = panel.getByRole("link", { name: `${labels.search}: Dresden`, exact: true });
      await expect(search).toHaveAttribute("href", "https://www.google.com/maps/search/?api=1&query=hotels%20Dresden%20DE");
      await context.route("https://www.google.com/maps/search/**", route => route.fulfill({ body: "Search destination inspected by isolated test." }));
      const popupPromise = page.waitForEvent("popup");
      await search.click();
      const popup = await popupPromise;
      await expect(popup).toHaveURL("https://www.google.com/maps/search/?api=1&query=hotels%20Dresden%20DE");
      await popup.close();
      const controls = {
        mode: await getControlSize(panel.getByLabel(labels.mode)), hours: await getControlSize(panel.getByLabel(labels.hours)),
        town: await getControlSize(panel.getByRole("button", { name: "Dresden", exact: true })), search: await getControlSize(search),
        save: await getControlSize(panel.getByRole("button", { name: labels.save, exact: true })),
      };
      await capturePage(page, page.getByTestId("tonight-preview"), `${prefix}-preview.png`);
      await context.setOffline(true);
      await panel.getByRole("button", { name: labels.save, exact: true }).click();
      await expect(panel).toContainText(copy.tripSave.offline);
      await context.setOffline(false);
      await panel.getByRole("button", { name: labels.save, exact: true }).click();
      await expect(page.getByTestId("plan-day-1-lock")).toHaveText(copy.roadTrip.stayHeld);
      const night = page.getByTestId("overnight-1");
      await night.getByLabel(labels.state).selectOption("tentative");
      await night.getByLabel(copy.transitHotels.hotelName).fill("Hotel Łódź / Peñíscola");
      await night.getByLabel(copy.transitHotels.address, { exact: true }).fill("Calle Peñíscola 5, Dresden");
      await night.getByLabel(labels.bookingUrl, { exact: true }).fill("https://example.com/hotel?q=%C5%81%C3%B3d%C5%BA");
      const hotelControls = {
        state: await getControlSize(night.getByLabel(labels.state)), link: await getControlSize(night.getByLabel(labels.bookingUrl, { exact: true })),
        name: await getControlSize(night.getByLabel(copy.transitHotels.hotelName)), address: await getControlSize(night.getByLabel(copy.transitHotels.address, { exact: true })),
        save: await getControlSize(night.getByRole("button", { name: labels.saveHotel, exact: true })),
      };
      await night.getByRole("button", { name: labels.saveHotel, exact: true }).click();
      await expect(page.getByTestId("plan-day-1")).toContainText(labels.tentative);
      await page.reload();
      await expect(night.getByLabel(copy.transitHotels.hotelName)).toHaveValue("Hotel Łódź / Peñíscola");
      await expect(night.getByLabel(labels.bookingUrl, { exact: true })).toHaveValue("https://example.com/hotel?q=%C5%81%C3%B3d%C5%BA");
      await capturePage(page, page.getByTestId("plan-day-1"), `${prefix}-tentative-day.png`);
      await capturePage(page, night, `${prefix}-tentative-vault.png`);
      const header = page.getByTestId("trip-header");
      await header.getByRole("button", { name: copy.roadTrip.emergencyDossierBtn }).click();
      await expect(page.getByTestId("emergency-dossier")).toContainText("Hotel Łódź / Peñíscola");
      await expect(page.getByTestId("emergency-dossier")).toContainText(labels.tentative);
      await page.getByTestId("emergency-dossier").screenshot({ path: `${prefix}-tentative-document.png` });
      await page.keyboard.press("Escape");
      const partnerContext = await browser.newContext({ viewport });
      try {
        await partnerContext.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
        const partner = await partnerContext.newPage();
        await partner.clock.setFixedTime(BEFORE_DEPARTURE);
        partner.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
        partner.on("pageerror", error => errors.push(error.message));
        await loginViaKeypad(partner, "Marlena");
        await partner.goto("/?tab=road-trip");
        await expect(partner.getByTestId("overnight-1").getByLabel(copy.transitHotels.hotelName)).toHaveValue("Hotel Łódź / Peñíscola");
        await night.getByLabel(labels.state).selectOption("booked");
        await context.setOffline(true);
        await night.getByRole("button", { name: copy.transitHotels.lock, exact: true }).click();
        await expect(night).toContainText(copy.tripSave.offline);
        await context.setOffline(false);
        await night.getByRole("button", { name: copy.transitHotels.lock, exact: true }).click();
        await expect(night.getByText(copy.transitHotels.locked, { exact: true })).toBeVisible();
        await expect(page.getByTestId("tonight-stop").getByRole("button", { name: "Nuremberg", exact: true })).toHaveCount(0);
        await page.getByTestId("tonight-stop").getByRole("button", { name: "Dresden", exact: true }).click();
        await expect(page.getByTestId("tonight-preview")).toContainText(labels.fixed);
        await capturePage(page, night, `${prefix}-booked-vault.png`);
        await partner.getByTestId("overnight-1").getByLabel(labels.state).selectOption("tentative");
        await partner.getByTestId("overnight-1").getByRole("button", { name: labels.saveHotel, exact: true }).click();
        await expect(partner.getByTestId("overnight-1")).toContainText(copy.tripSave.outdated);
        await partner.reload();
        await expect(partner.getByTestId("plan-day-1")).toContainText(labels.booked);
        await capturePage(partner, partner.getByTestId("plan-day-1"), `${prefix}-partner.png`);
        await page.reload();
        await header.getByRole("button", { name: copy.roadTrip.pocketCardBtn }).click();
        await expect(page.getByRole("dialog")).toContainText("Hotel Łódź / Peñíscola");
        await expect(page.getByRole("dialog")).not.toContainText("Calle Peñíscola 5, Dresden");
        await page.keyboard.press("Escape");
        await header.getByRole("button", { name: copy.roadTrip.emergencyDossierBtn }).click();
        await expect(page.getByTestId("emergency-dossier")).toContainText("https://example.com/hotel?q=%C5%81%C3%B3d%C5%BA");
        await expect(page.getByTestId("emergency-dossier")).toContainText("Calle Peñíscola 5, Dresden");
        await page.getByTestId("emergency-dossier").screenshot({ path: `${prefix}-booked-document.png` });
        await page.keyboard.press("Escape");
        await expect(night).toContainText(copy.transitHotels.cancelHelp);
        await night.getByRole("button", { name: copy.transitHotels.cancel, exact: true }).click();
        await expect(night.getByLabel(copy.transitHotels.hotelName)).toHaveValue("");
        await expect(page.getByTestId("trip-km-progress")).toHaveText(progress!);
        expect(errors).toEqual([]);
        const client = database();
        try { expect((await client.execute("SELECT count(*) AS count FROM trip_checkins")).rows[0].count).toBe(0); }
        finally { client.close(); }
        await writeFile(`${prefix}-observations.json`, JSON.stringify({ viewport, language, errors, controls, hotelControls,
          journeys: ["candidates", "within seven hours", "nothing fits", "preview", "search popup (intercepted)", "offline refusal", "tentative", "reload", "day card", "Vault", "documents", "booked", "fixed booking", "partner stale screen", "partner reload", "release explanation", "no check-in"] }, null, 2));
      } finally { await partnerContext.close(); }
    });
  }
}

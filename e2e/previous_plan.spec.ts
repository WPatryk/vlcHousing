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
const evidence = ".scratch/adjustable-road-trip-final/evidence/70/browser";
const BEFORE_DEPARTURE = new Date("2026-11-01T10:00:00+01:00");
const WITH_PROGRESS = new Date("2026-11-03T16:00:00+01:00");
const columns = ["departure_at", "arrival_at", "days", "pinned_anchors", "scheduled_arrival_at", "slack_minutes", "german_connection", "day_driving_allowances", "day_departure_times", "plan_version", "previous_plan", "main_break_minutes"];
const observations: unknown[] = [];
let original: Row;
const database = () => createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}`, timeout: DATABASE_LOCK_TIMEOUT_MS });

test.beforeEach(async () => {
  await resetTripState();
  const client = database();
  try {
    original = (await client.execute("SELECT * FROM trip_plan")).rows[0];
    const plan = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"], germanConnection: "hermsdorf",
      dayDrivingAllowances: [{ date: "2026-11-04", scope: "today", minutes: 600 }], dayDepartureTimes: [{ date: "2026-11-05", time: "08:00" }] }, []);
    await client.execute({ sql: `UPDATE trip_plan SET ${columns.map(column => `${column} = ?`).join(", ")}`, args: [
      plan.departureAt, plan.arrivalAt, plan.days, plan.pinnedAnchors.join(","), plan.scheduledArrivalAt, plan.slackMinutes, "hermsdorf", JSON.stringify(plan.dayDrivingAllowances), JSON.stringify(plan.dayDepartureTimes), 0, null, 60,
    ] });
    await client.execute("INSERT INTO trip_overnight_stays (night_index, node_id, status, hotel_name, address, booking_url, updated_by, updated_at) VALUES (1, 'de-dresden', 'suggested', 'Previous hotel Łódź', 'Peñíscola 5', 'https://example.com/previous', 'Patryk', '2026-11-01T09:00:00Z')");
  } finally { client.close(); }
});

test.afterEach(async ({ page }) => {
  await page.close();
  const client = database();
  try { await client.execute({ sql: `UPDATE trip_plan SET ${columns.map(column => `${column} = ?`).join(", ")}`, args: columns.map(column => original[column]) }); }
  finally { client.close(); }
  await resetTripState();
});

async function size(control: Locator) {
  const box = await control.boundingBox();
  if (!box) throw new Error("Expected a visible control");
  expect(box.height).toBeGreaterThanOrEqual(MIN_CONTROL_SIZE_PX);
  expect(box.width).toBeGreaterThanOrEqual(MIN_CONTROL_SIZE_PX);
  return box;
}

async function capture(page: Page, panel: Locator, filename: string) {
  await panel.getByRole("heading").scrollIntoViewIfNeeded();
  await page.screenshot({ path: filename });
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  for (const language of ["en", "pl"] as const) {
    test(`restores the shared previous plan safely at ${viewport.width} in ${language}`, async ({ page, browser, context }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      const copy = translations[language];
      const labels = copy.previousPlan;
      const errors: string[] = [];
      await page.setViewportSize(viewport);
      await page.clock.setFixedTime(BEFORE_DEPARTURE);
      await context.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      page.on("pageerror", error => errors.push(error.message));
      await loginViaKeypad(page, "Patryk");
      await page.goto("/?tab=road-trip");
      await page.getByRole("button", { name: copy.roadTrip.tripSettingsBtn, exact: true }).click();
      const settings = page.locator("#trip-settings-panel");
      await settings.getByLabel(copy.routeCosts.arrival, { exact: true }).fill("2026-11-07T15:00:00+01:00");
      await settings.getByLabel(copy.routeCosts.mainBreakMinutes, { exact: true }).fill("65");
      await settings.getByRole("button", { name: copy.routeCosts.save, exact: true }).click();
      await expect(settings.getByRole("status")).toHaveText(copy.routeCosts.saved);
      await page.reload();
      const panel = page.getByTestId("previous-plan");
      const open = panel.getByRole("button", { name: labels.preview, exact: true });
      await open.click();
      await expect(panel).toContainText("Previous hotel Łódź");
      await expect(panel).toContainText("https://example.com/previous");
      await expect(panel.getByText(`1: Dresden · ${copy.tonightStop.tentative} · Previous hotel Łódź · Peñíscola 5 · https://example.com/previous`, { exact: true })).toBeVisible();
      await mkdir(evidence, { recursive: true });
      const prefix = `${evidence}/${viewport.width}-${language}`;
      await capture(page, panel, `${prefix}-reloaded.png`);
      const openBox = await size(open);
      const partnerContext = await browser.newContext({ viewport });
      try {
        await partnerContext.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
        const partner = await partnerContext.newPage();
        await partner.clock.setFixedTime(BEFORE_DEPARTURE);
        partner.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
        partner.on("pageerror", error => errors.push(error.message));
        await loginViaKeypad(partner, "Marlena");
        await partner.goto("/?tab=road-trip");
        const partnerPanel = partner.getByTestId("previous-plan");
        await partnerPanel.getByRole("button", { name: labels.preview, exact: true }).click();
        await expect(partnerPanel).toContainText("Previous hotel Łódź");
        await capture(partner, partnerPanel, `${prefix}-partner.png`);
        await partnerPanel.getByLabel(labels.confirm).check();

        await page.clock.setFixedTime(WITH_PROGRESS);
        await page.getByRole("button", { name: copy.whereAreWe.atCheckpoint.replace("{place}", "Wrocław"), exact: true }).click();
        await expect(panel).toContainText("374 km");
        const save = panel.getByRole("button", { name: labels.restore, exact: true });
        await expect(save).toBeDisabled();
        const confirmBox = await size(panel.getByLabel(labels.confirm));
        await panel.getByLabel(labels.confirm).check();
        await expect(save).toBeEnabled();
        const saveBox = await size(save);
        await capture(page, panel, `${prefix}-newer-progress-confirmation.png`);
        await save.scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${prefix}-arrival-confirmation.png` });
        const progress = await page.getByTestId("trip-km-progress").textContent();
        await context.setOffline(true);
        await save.click();
        await expect(panel).toContainText(copy.tripSave.offline);
        await context.setOffline(false);

        await save.click();
        await expect(page.getByTestId("previous-plan-preview")).toHaveCount(0);
        await expect(page.getByTestId("trip-km-progress")).toHaveText(progress!);
        await page.reload();
        await expect(page.getByTestId("overnight-1").getByLabel(copy.transitHotels.hotelName)).toHaveValue("Previous hotel Łódź");
        await capture(page, panel, `${prefix}-restored.png`);
        await partnerPanel.getByRole("button", { name: labels.restore, exact: true }).click();
        await expect(partnerPanel).toContainText(copy.tripSave.outdated);
        const reloadBox = await size(partnerPanel.getByRole("button", { name: copy.tripSave.reload }));
        await capture(partner, partnerPanel, `${prefix}-outdated.png`);

        await page.clock.setFixedTime(new Date("2026-11-08T12:00:00+01:00"));
        await page.reload();
        await panel.getByRole("button", { name: labels.preview, exact: true }).click();
        await expect(panel).toContainText(labels.infeasible);
        await expect(panel.getByRole("button", { name: labels.restore, exact: true })).toBeDisabled();
        await capture(page, panel, `${prefix}-infeasible.png`);
        expect(errors).toEqual([]);
        observations.push({ viewport, language, openBox, confirmBox, saveBox, reloadBox, errors, hasReloadAndPartnerVisibility: true, hasNewerProgress: true, hasArrivalConfirmation: true, hasRestore: true, hasOutdatedScreen: true, hasInfeasiblePreview: true });
        await writeFile(`${evidence}/observations.json`, JSON.stringify(observations, null, 2));
      } finally { await partnerContext.close(); }
    });
  }
}

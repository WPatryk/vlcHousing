import { test, expect, type Locator } from "@playwright/test";
import { createClient, type Row } from "@libsql/client";
import path from "node:path";
import { mkdir, writeFile } from "node:fs/promises";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";
import { translations } from "../src/lib/i18n/translations";
import { computeSavedTrip, DEFAULT_TRIP_SETTINGS } from "../src/lib/calculators/trip_settings";

const JOURNEY_TIMEOUT_MS = 180_000;
const MIN_CONTROL_SIZE_PX = 44;
const evidence = ".scratch/adjustable-road-trip-final/evidence/67/browser";
const columns = ["departure_at", "arrival_at", "days", "pinned_anchors", "scheduled_arrival_at", "slack_minutes", "german_connection", "day_driving_allowances", "plan_version"];
let original: Row;

test.beforeEach(async () => {
  await resetTripState();
  const database = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}` });
  try {
    original = (await database.execute("SELECT * FROM trip_plan")).rows[0];
    const plan = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"], germanConnection: "hermsdorf" }, []);
    await database.execute({ sql: `UPDATE trip_plan SET ${columns.map(column => `${column} = ?`).join(", ")}`, args: [
      plan.departureAt, plan.arrivalAt, plan.days, plan.pinnedAnchors.join(","), plan.scheduledArrivalAt, plan.slackMinutes, "hermsdorf", null, 0,
    ] });
  } finally { database.close(); }
});

test.afterEach(async ({ page }) => {
  await page.close();
  const database = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}` });
  try { await database.execute({ sql: `UPDATE trip_plan SET ${columns.map(column => `${column} = ?`).join(", ")}`, args: columns.map(column => original[column]) }); }
  finally { database.close(); }
  await resetTripState();
});

async function getControlSize(control: Locator) {
  const bounds = await control.boundingBox();
  if (!bounds) throw new Error("Expected a visible control");
  expect(bounds.height).toBeGreaterThanOrEqual(MIN_CONTROL_SIZE_PX);
  expect(bounds.width).toBeGreaterThanOrEqual(MIN_CONTROL_SIZE_PX);
  return bounds;
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  for (const language of ["en", "pl"] as const) {
    test(`previews and shares a driving allowance at ${viewport.width} in ${language}`, async ({ page, browser, context }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      const copy = translations[language];
      const allowance = copy.drivingAllowance;
      const errors: string[] = [];
      await page.setViewportSize(viewport);
      await page.clock.setFixedTime(new Date("2026-11-03T11:30:00+01:00"));
      await context.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      page.on("pageerror", error => errors.push(error.message));
      await loginViaKeypad(page, "Patryk");
      await page.goto("/?tab=road-trip");
      const open = page.getByRole("button", { name: allowance.title, exact: true });
      const openBox = await getControlSize(open);
      await open.click();
      const form = page.getByTestId("allowance-form");
      const hours = form.getByLabel(allowance.hours, { exact: true });
      const scope = form.getByLabel(allowance.scope, { exact: true });
      const save = form.getByRole("button", { name: allowance.save, exact: true });
      await expect(scope).toHaveValue("today");
      await expect(form.getByLabel(copy.routeCosts.departure, { exact: true })).toHaveValue("2026-11-03T12:00:00+01:00");
      const sizes = { open: openBox, hours: await getControlSize(hours), scope: await getControlSize(scope), save: await getControlSize(save) };
      await hours.fill("12");
      await expect(form.getByTestId("allowance-preview")).toContainText(allowance.unknown);
      await expect(save).toBeEnabled();
      await mkdir(evidence, { recursive: true });
      await form.scrollIntoViewIfNeeded();
      await page.screenshot({ path: `${evidence}/preview-${viewport.width}-${language}.png`, fullPage: true });
      await scope.selectOption("remaining");
      await hours.fill("1");
      await expect(form.getByRole("alert")).toContainText(allowance.infeasible);
      await expect(save).toBeDisabled();
      await page.screenshot({ path: `${evidence}/infeasible-${viewport.width}-${language}.png`, fullPage: true });
      await scope.selectOption("today");
      await hours.fill("12");
      await form.getByLabel(copy.routeCosts.arrival, { exact: true }).fill("2026-11-07T15:00:00+01:00");
      await expect(form.getByTestId("allowance-pins-note")).toHaveText(allowance.pinsNote);
      await expect(save).toBeDisabled();
      const confirm = form.getByLabel(allowance.confirm, { exact: true });
      const confirmBox = await getControlSize(confirm);
      await page.screenshot({ path: `${evidence}/confirmation-${viewport.width}-${language}.png`, fullPage: true });
      await confirm.check();
      await expect(save).toBeEnabled();
      await context.setOffline(true);
      await save.click();
      await expect(form.getByRole("alert")).toHaveText(copy.tripSave.offline);
      await context.setOffline(false);
      await save.click();
      await expect(page.getByText(`${allowance.savedRules}: ${language === "pl" ? "wt., 3 lis" : "Tue 3 Nov"}: 12 h 0 min (${allowance.today})`, { exact: true })).toBeVisible();
      await page.reload();
      await open.click();
      await expect(hours).toHaveValue("12");
      await expect(form.getByLabel(copy.routeCosts.arrival, { exact: true })).toHaveValue("2026-11-07T15:00:00+01:00");
      await page.screenshot({ path: `${evidence}/reloaded-${viewport.width}-${language}.png`, fullPage: true });
      const partnerContext = await browser.newContext({ viewport });
      try {
        await partnerContext.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
        const partner = await partnerContext.newPage();
        await partner.clock.setFixedTime(new Date("2026-11-03T11:30:00+01:00"));
        partner.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
        partner.on("pageerror", error => errors.push(error.message));
        await loginViaKeypad(partner, "Marlena");
        await partner.goto("/?tab=road-trip");
        await partner.getByRole("button", { name: allowance.title, exact: true }).click();
        await expect(partner.getByTestId("allowance-form").getByLabel(allowance.hours, { exact: true })).toHaveValue("12");
        await partner.screenshot({ path: `${evidence}/partner-${viewport.width}-${language}.png`, fullPage: true });
        await page.clock.setFixedTime(new Date("2026-11-04T00:15:00+01:00"));
        await page.reload();
        await open.click();
        await expect(hours).toHaveValue("10");
        await expect(form).toContainText(language === "pl" ? "śr., 4 lis" : "Wed 4 Nov");
        await page.getByRole("button", { name: copy.whereAreWe.atCheckpoint.replace("{place}", "Wrocław"), exact: true }).click();
        await hours.fill("12");
        await scope.selectOption("remaining");
        await expect(save).toBeEnabled();
        await save.click();
        await expect(page.getByText(`${allowance.savedRules}: ${language === "pl" ? "wt., 3 lis" : "Tue 3 Nov"}: 12 h 0 min (${allowance.today}); ${language === "pl" ? "śr., 4 lis" : "Wed 4 Nov"}: 12 h 0 min (${allowance.remaining})`, { exact: true })).toBeVisible();
        await page.screenshot({ path: `${evidence}/after-midnight-${viewport.width}-${language}.png`, fullPage: true });
        const progressDatabase = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}` });
        try {
          expect((await progressDatabase.execute("SELECT km_from_start FROM trip_checkins")).rows.map(row => row.km_from_start)).toEqual([373.7]);
        } finally { progressDatabase.close(); }
        const partnerForm = partner.getByTestId("allowance-form");
        await partnerForm.getByLabel(allowance.hours, { exact: true }).fill("8");
        await partnerForm.getByRole("button", { name: allowance.save, exact: true }).click();
        await expect(partnerForm.getByRole("alert")).toHaveText(copy.tripSave.outdated);
      } finally { await partnerContext.close(); }
      expect(errors).toEqual([]);
      await writeFile(`${evidence}/observations-${viewport.width}-${language}.json`, JSON.stringify({ viewport, language, errors, controls: { ...sizes, confirm: confirmBox }, journeys: ["preview", "infeasible", "arrival confirmation", "offline refusal", "save", "reload", "partner", "midnight expiry", "remaining days", "progress unchanged", "outdated screen"] }, null, 2));
    });
  }
}

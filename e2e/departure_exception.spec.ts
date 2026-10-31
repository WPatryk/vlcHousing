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
const evidence = ".scratch/adjustable-road-trip-final/evidence/68/browser";
const columns = ["departure_at", "arrival_at", "days", "pinned_anchors", "scheduled_arrival_at", "slack_minutes", "german_connection", "day_driving_allowances", "day_departure_times", "plan_version"];
const BEFORE_DEPARTURE = new Date("2026-11-01T10:00:00+01:00");
let original: Row;

const database = () => createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}` });

test.beforeEach(async () => {
  await resetTripState();
  const client = database();
  try {
    original = (await client.execute("SELECT * FROM trip_plan")).rows[0];
    const plan = computeSavedTrip({ ...DEFAULT_TRIP_SETTINGS, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"], germanConnection: "hermsdorf" }, []);
    await client.execute({ sql: `UPDATE trip_plan SET ${columns.map(column => `${column} = ?`).join(", ")}`, args: [
      plan.departureAt, plan.arrivalAt, plan.days, plan.pinnedAnchors.join(","), plan.scheduledArrivalAt, plan.slackMinutes, "hermsdorf", null, null, 0,
    ] });
    await client.execute({ sql: "INSERT INTO trip_overnight_stays (night_index, node_id, status, hotel_name, updated_by, updated_at) VALUES (3, 'fr-beziers', 'suggested', 'Held in Béziers', 'Patryk', ?)", args: ["2026-10-31T00:00:00Z"] });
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

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  for (const language of ["en", "pl"] as const) {
    test(`sets, shares and clears a departure time for one day at ${viewport.width} in ${language}`, async ({ page, browser, context }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      const copy = translations[language];
      const departure = copy.departureException;
      const errors: string[] = [];
      await page.setViewportSize(viewport);
      await page.clock.setFixedTime(BEFORE_DEPARTURE);
      await context.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      page.on("pageerror", error => errors.push(error.message));
      await loginViaKeypad(page, "Patryk");
      await page.goto("/?tab=road-trip");
      const partnerContext = await browser.newContext({ viewport });
      try {
        await partnerContext.addInitScript(value => localStorage.setItem("vlc_lang_pref", value), language);
        const partner = await partnerContext.newPage();
        await partner.clock.setFixedTime(BEFORE_DEPARTURE);
        partner.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
        partner.on("pageerror", error => errors.push(error.message));
        await loginViaKeypad(partner, "Marlena");
        await partner.goto("/?tab=road-trip");
        await partner.getByRole("button", { name: copy.drivingAllowance.title, exact: true }).click();

        const open = page.getByRole("button", { name: copy.drivingAllowance.title, exact: true });
        await open.click();
        const form = page.getByTestId("departure-form");
        const date = form.getByLabel(departure.date, { exact: true });
        const time = form.getByLabel(departure.time, { exact: true });
        const normal = form.getByRole("button", { name: departure.normal, exact: true });
        const save = form.getByRole("button", { name: departure.save, exact: true });
        const [day4, day6] = language === "pl" ? ["śr., 4 lis", "pt., 6 lis"] : ["Wed 4 Nov", "Fri 6 Nov"];
        await expect(date.locator("option")).toHaveText(language === "pl" ? ["śr., 4 lis", "czw., 5 lis", "pt., 6 lis"] : ["Wed 4 Nov", "Thu 5 Nov", "Fri 6 Nov"]);
        await expect(time).toHaveAttribute("type", "time");
        await expect(time).toHaveValue("07:00");
        await expect(save).toBeDisabled();
        const sizes = { open: await getControlSize(open), date: await getControlSize(date), time: await getControlSize(time), normal: await getControlSize(normal), save: await getControlSize(save) };
        await time.fill("09:30");
        await expect(form.getByTestId("departure-start")).toContainText("09:30");
        await expect(form.getByTestId("allowance-preview")).toContainText(departure.unknown);
        await expect(save).toBeEnabled();
        await mkdir(evidence, { recursive: true });
        await form.scrollIntoViewIfNeeded();
        await page.screenshot({ path: `${evidence}/preview-${viewport.width}-${language}.png`, fullPage: true });
        await context.setOffline(true);
        await save.click();
        await expect(form.getByRole("alert")).toHaveText(copy.tripSave.offline);
        await context.setOffline(false);
        await save.click();
        await expect(page.getByText(`${departure.saved}: ${day4} 09:30`, { exact: true })).toBeVisible();
        await expect(page.getByTestId("plan-day-2")).toContainText("09:30–");
        await expect(page.getByTestId("plan-day-3")).toContainText("07:00–");

        await page.reload();
        await open.click();
        await expect(page.getByText(`${departure.saved}: ${day4} 09:30`, { exact: true })).toBeVisible();
        await expect(time).toHaveValue("09:30");
        await page.screenshot({ path: `${evidence}/reloaded-${viewport.width}-${language}.png`, fullPage: true });

        await date.selectOption("2026-11-06");
        await time.fill("13:00");
        await expect(form.getByTestId("departure-conflicts")).toContainText(departure.night.replace("{night}", "3").replace("{town}", "Béziers").replace("{state}", departure.held));
        await expect(save).toBeDisabled();
        await page.screenshot({ path: `${evidence}/conflict-${viewport.width}-${language}.png`, fullPage: true });
        await form.getByLabel(copy.routeCosts.arrival, { exact: true }).fill("2026-11-06T22:00:00+01:00");
        await expect(form.getByTestId("departure-conflicts")).toHaveCount(0);
        await expect(save).toBeDisabled();
        const confirm = form.getByLabel(departure.confirm, { exact: true });
        const confirmBox = await getControlSize(confirm);
        await page.screenshot({ path: `${evidence}/confirmation-${viewport.width}-${language}.png`, fullPage: true });
        await confirm.check();
        await expect(save).toBeEnabled();
        await save.click();
        await expect(page.getByText(`${departure.saved}: ${day4} 09:30; ${day6} 13:00`, { exact: true })).toBeVisible();
        await expect(page.getByTestId("plan-day-3-lock")).toHaveText(copy.roadTrip.stayHeld);

        await partner.reload();
        await partner.getByRole("button", { name: copy.drivingAllowance.title, exact: true }).click();
        await expect(partner.getByText(`${departure.saved}: ${day4} 09:30; ${day6} 13:00`, { exact: true })).toBeVisible();
        await expect(partner.getByTestId("plan-day-2")).toContainText("09:30–");
        await partner.screenshot({ path: `${evidence}/partner-${viewport.width}-${language}.png`, fullPage: true });

        await date.selectOption("2026-11-04");
        await normal.click();
        await expect(time).toHaveValue("07:00");
        await save.click();
        await expect(page.getByText(`${departure.saved}: ${day6} 13:00`, { exact: true })).toBeVisible();
        await expect(page.getByTestId("plan-day-2")).toContainText("07:00–");
        await page.screenshot({ path: `${evidence}/cleared-${viewport.width}-${language}.png`, fullPage: true });

        const partnerForm = partner.getByTestId("departure-form");
        await partnerForm.getByLabel(departure.date, { exact: true }).selectOption("2026-11-05");
        await partnerForm.getByLabel(departure.time, { exact: true }).fill("08:00");
        await partnerForm.getByRole("button", { name: departure.save, exact: true }).click();
        await expect(partnerForm.getByRole("alert")).toHaveText(copy.tripSave.outdated);

        const client = database();
        try {
          const [row] = (await client.execute("SELECT day_departure_times, arrival_at FROM trip_plan")).rows;
          expect(JSON.parse(String(row.day_departure_times))).toEqual([{ date: "2026-11-06", time: "13:00" }]);
          expect(row.arrival_at).toBe("2026-11-06T22:00:00+01:00");
          expect((await client.execute("SELECT night_index, node_id, status FROM trip_overnight_stays")).rows.map(stay => [stay.night_index, stay.node_id, stay.status])).toEqual([[3, "fr-beziers", "suggested"]]);
        } finally { client.close(); }
        expect(errors).toEqual([]);
        await writeFile(`${evidence}/observations-${viewport.width}-${language}.json`, JSON.stringify({ viewport, language, errors, controls: { ...sizes, confirm: confirmBox },
          journeys: ["set", "preview", "offline refusal", "save", "day card", "reload", "booking conflict", "arrival confirmation", "partner view", "clear", "outdated screen", "held stop unchanged"] }, null, 2));
      } finally { await partnerContext.close(); }
    });
  }
}

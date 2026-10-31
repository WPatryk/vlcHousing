import { test, expect } from "@playwright/test";
import { createClient } from "@libsql/client";
import path from "node:path";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";

const BUSY_TIMEOUT_MS = 5000;
const JOURNEY_TIMEOUT_MS = 120_000;

test.afterEach(async ({ page }) => {
  await page.close();
  await resetTripState();
  const database = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}` });
  try {
    await database.execute(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
    await database.execute("UPDATE trip_plan SET pinned_anchors = 'arrival,days', departure_at = '2026-11-03T07:00:00+01:00', arrival_at = '2026-11-06T15:00:00+01:00', days = 4, scheduled_arrival_at = '2026-11-06T14:22:00+01:00', slack_minutes = 38");
  } finally {
    database.close();
  }
});

test("uses a saved check-in for the remaining plan and suggestions when arrival is a later target", async ({ page }) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  const errors: string[] = [];
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("pageerror", error => errors.push(error.message));
  await resetTripState();
  await page.clock.setFixedTime(new Date("2026-11-04T10:00:00+01:00"));
  await loginViaKeypad(page, "Patryk");
  await page.goto("/?tab=road-trip");
  await page.getByRole("button", { name: "Trip settings", exact: true }).click();
  const settings = page.locator("#trip-settings-panel");
  await settings.getByRole("button", { name: "Keep days fixed", exact: true }).click();
  await settings.getByRole("button", { name: "Keep departure fixed", exact: true }).click();
  await settings.getByLabel("Target arrival date and time", { exact: true }).fill("2026-11-08T15:00:00+01:00");
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(settings.getByRole("status")).toHaveText("Settings saved.");
  await page.getByRole("button", { name: "We're at Wrocław", exact: true }).click();
  await page.getByRole("button", { name: "We're at Dresden", exact: true }).click();
  await expect(page.getByTestId("trip-km-progress")).toHaveText("647 / 2,767 km");
  await expect(page.getByTestId("plan-day-1")).toHaveCount(0);
  await expect(page.getByTestId("plan-day-2")).toContainText("10:00");
  await expect(page.getByTestId("replan-option-longer_break")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("trip-km-progress")).toHaveText("647 / 2,767 km");
  await expect(page.getByTestId("plan-day-1")).toHaveCount(0);
  await expect(page.getByTestId("replan-option-longer_break")).toBeVisible();
  expect(errors).toEqual([]);
});

import { test, expect } from "@playwright/test";
import { createClient } from "@libsql/client";
import path from "node:path";
import { loginViaKeypad } from "./helpers/auth";
import { resetTripState } from "./helpers/trip_state";

const BUSY_TIMEOUT_MS = 5000;
const JOURNEY_TIMEOUT_MS = 120_000;
const ENTRY_LEG_LOCKED = "The road through Poland cannot change after a position is saved. Send any waiting position updates and keep the original road. Nothing was saved.";

test.beforeEach(resetTripState);
test.afterEach(async ({ page }) => {
  await page.close();
  await resetTripState();
  const database = createClient({ url: `file:${path.join(process.cwd(), ".e2e/properties.db")}` });
  try {
    await database.execute(`PRAGMA busy_timeout = ${BUSY_TIMEOUT_MS}`);
    await database.execute("UPDATE trip_plan SET active_route_id = 'R1', entry_leg = 'PL_S8_A4', hotel_night_rate_eur = 100");
  } finally {
    database.close();
  }
});

test("allows both entry legs before progress and protects stored progress across corridor switches", async ({ page }) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await loginViaKeypad(page, "Patryk");
  await page.goto("/?tab=road-trip");
  await page.getByRole("button", { name: "Trip settings", exact: true }).click();
  const settings = page.locator("#trip-settings-panel");
  await settings.getByLabel("Road through Poland").selectOption("PL_A2");
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(page.getByTestId("active-route-map")).toHaveAttribute("data-entry", "PL_A2");
  await settings.getByLabel("Road through Poland").selectOption("PL_S8_A4");
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(page.getByTestId("active-route-map")).toHaveAttribute("data-entry", "PL_S8_A4");
  await page.getByRole("button", { name: "We're at Sieradz", exact: true }).click();
  await expect(page.getByTestId("trip-km-progress")).toHaveText("225 / 2,767 km");
  await settings.getByLabel("Road through Poland").selectOption("PL_A2");
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(settings.getByRole("alert")).toHaveText(ENTRY_LEG_LOCKED);
  await page.reload();
  await expect(page.getByTestId("active-route-map")).toHaveAttribute("data-entry", "PL_S8_A4");
  await page.getByRole("article", { name: "R2", exact: true }).getByRole("button", { name: "Use this route" }).click();
  await expect(page.getByRole("alertdialog")).toBeVisible();
  await page.getByRole("button", { name: "Switch route", exact: true }).click();
  await expect(page.getByTestId("route-name")).toContainText("R2");
  await expect(page.getByTestId("trip-km-progress")).toHaveText(/^0 \//);
  await page.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: "Use this route" }).click();
  await expect(page.getByTestId("trip-km-progress")).toHaveText("225 / 2,767 km");
});

test("rejects a partner form based on an older entry leg before progress exists", async ({ page, browser }) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await loginViaKeypad(page, "Patryk");
  await page.goto("/?tab=road-trip");
  await page.getByRole("button", { name: "Trip settings", exact: true }).click();
  const settings = page.locator("#trip-settings-panel");
  await settings.getByLabel("Usual hotel price (€ per night)").fill("125");
  const partnerContext = await browser.newContext();
  try {
    const partner = await partnerContext.newPage();
    await loginViaKeypad(partner, "Marlena");
    await partner.goto("/?tab=road-trip");
    await partner.getByRole("button", { name: "Trip settings", exact: true }).click();
    await partner.getByLabel("Road through Poland").selectOption("PL_A2");
    await partner.getByRole("button", { name: "Save settings", exact: true }).click();
    await expect(partner.getByTestId("active-route-map")).toHaveAttribute("data-entry", "PL_A2");
    await settings.getByRole("button", { name: "Save settings", exact: true }).click();
    await expect(settings.getByRole("alert")).toContainText("Your partner changed the route or the road through Poland or Germany.");
    await expect(page.getByTestId("active-route-map")).toHaveAttribute("data-entry", "PL_A2");
    await expect(settings.getByLabel("Usual hotel price (€ per night)")).toHaveValue("100");
  } finally {
    await partnerContext.close();
  }
});

test("blocks entry changes while a local check-in waits offline and keeps it after sync", async ({ page, context }) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  await loginViaKeypad(page, "Patryk");
  await page.goto("/?tab=road-trip");
  await page.getByRole("button", { name: "Trip settings", exact: true }).click();
  const settings = page.locator("#trip-settings-panel");
  await context.setOffline(true);
  await page.getByRole("button", { name: "We're at Sieradz", exact: true }).click();
  await expect(page.getByText("Position updates waiting to send: 1")).toBeVisible();
  await settings.getByLabel("Road through Poland").selectOption("PL_A2");
  await settings.getByRole("button", { name: "Save settings", exact: true }).click();
  await expect(settings.getByRole("alert")).toHaveText(ENTRY_LEG_LOCKED);
  await expect(page.getByText("Position updates waiting to send: 1")).toBeVisible();
  await context.setOffline(false);
  await expect(page.getByText("Position updates waiting to send: 0")).toBeVisible();
  await page.reload();
  await expect(page.getByTestId("active-route-map")).toHaveAttribute("data-entry", "PL_S8_A4");
  await expect(page.getByTestId("trip-km-progress")).toHaveText("225 / 2,767 km");
});

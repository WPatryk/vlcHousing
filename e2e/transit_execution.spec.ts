import { test, expect, type Page } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace } from "./helpers/navigation";
import { resetTripState, setVehicleHeight } from "./helpers/trip_state";

const ON_SCHEDULE = new Date("2026-11-03T09:00:00+01:00");
const DELAYED = new Date("2026-11-04T10:00:00+01:00");
const NEXT_MORNING = new Date("2026-11-05T10:00:00+01:00");
const SIERADZ_KM = /^225 \/ 2,767 km$/;

async function openRoadTripAt(page: Page, time?: Date) {
  if (time) await page.clock.setFixedTime(time);
  await page.goto("/?tab=road-trip");
  await expect(page.getByTestId("trip-header")).toBeVisible();
}

test.describe.configure({ mode: "serial" });

test.describe("Road Trip workspace journey (E2E)", () => {
  const consoleErrors: string[] = [];
  test.beforeEach(async ({ page }) => {
    consoleErrors.length = 0;
    page.on("console", (message) => {
      if (message.type() === "error") consoleErrors.push(message.text());
    });
    page.on("pageerror", (error) => consoleErrors.push(error.message));
    await resetTripState();
    await loginViaKeypad(page, "Patryk");
  });
  test.afterEach(() => {
    expect(consoleErrors).toEqual([]);
  });
  test.afterAll(resetTripState);

  test("plans four days, flags a delay, applies extend-today and vetoes moving a locked hotel", async ({ page }) => {
    await openRoadTripAt(page);
    await expect(page.getByTestId("trip-dates")).toContainText("Tue 3 Nov, 07:00");
    await expect(page.getByTestId("trip-dates")).toContainText("Fri 6 Nov, 15:00");
    await expect(page.getByTestId("plan-day-1")).toContainText("Dresden");
    await expect(page.getByTestId("plan-day-2")).toContainText("Mulhouse");
    await expect(page.getByTestId("plan-day-3")).toContainText("Béziers");
    await expect(page.getByTestId("plan-day-4")).toContainText("Valencia");
    await expect(page.getByTestId("plan-day-2")).toContainText(/Sunrise \d\d:\d\d · Sunset \d\d:\d\d/);

    await openRoadTripAt(page, ON_SCHEDULE);
    await page.getByRole("button", { name: "We're at Sieradz" }).click();
    await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
    await expect(page.getByTestId("replan-banner")).toHaveCount(0);

    await openRoadTripAt(page, DELAYED);
    await page.getByRole("button", { name: "We're at Wrocław" }).click();
    await expect(page.getByTestId("replan-banner")).toBeVisible();
    await expect(page.getByTestId("plan-day-2")).toContainText("Karlsruhe");

    await page.getByTestId("replan-option-extend_today").getByRole("button", { name: "Apply" }).click();
    await expect(page.getByTestId("plan-day-2")).toContainText("Mulhouse");
    await expect(page.getByTestId("plan-day-2-lock")).toHaveText("Held, not booked");
    await expect(page.getByRole("region", { name: "Notifications" })).toContainText("Applied");
    await openRoadTripAt(page, DELAYED);
    await expect(page.getByTestId("plan-day-2")).toContainText("Mulhouse");

    await setVehicleHeight(2);
    await openRoadTripAt(page, DELAYED);
    const night = page.getByTestId("overnight-3");
    await night.getByLabel("Hotel name").fill("Journey hotel");
    await night.getByLabel("Address", { exact: true }).fill("1 Journey Street");
    await night.getByLabel("Booking reference").fill("JOURNEY-3");
    await night.getByLabel("Garage height limit (m)").fill("2.05");
    await night.getByRole("button", { name: "Lock stay", exact: true }).click();
    await expect(night.getByText("Locked", { exact: true })).toBeVisible();

    await openRoadTripAt(page, NEXT_MORNING);
    await page.getByRole("button", { name: "We're at Dresden" }).click();
    const blocked = page.getByTestId("replan-option-add_night");
    await expect(blocked).toContainText("Unlock first");
    await expect(blocked.getByRole("button")).toHaveCount(0);
  });

  test("asks for confirmation before moving the target arrival", async ({ page }) => {
    await openRoadTripAt(page, DELAYED);
    await page.getByRole("button", { name: "We're at Sieradz" }).click();
    const option = page.getByTestId("replan-option-add_night");
    await option.getByRole("button", { name: "Apply" }).click();
    await expect(page.getByRole("dialog")).toContainText("Fri 6 Nov, 15:00 → Sat 7 Nov, 15:00");
    await page.getByRole("button", { name: "Cancel" }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByTestId("trip-dates")).toContainText("Fri 6 Nov, 15:00");
  });

  test("switching the route updates the header", async ({ page }) => {
    await openRoadTripAt(page);
    await expect(page.getByTestId("route-name")).toContainText("R1");
    await page.getByRole("article", { name: "R1B" }).getByRole("button", { name: "Use this route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R1B");
    await page.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: "Use this route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R1 ·");
  });

  test("progress belongs to the route it was checked in on and returns when switching back", async ({ page }) => {
    await openRoadTripAt(page);
    await page.getByRole("button", { name: "We're at Sieradz" }).click();
    await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);

    const r2 = page.getByRole("article", { name: "R2", exact: true });
    await r2.getByRole("button", { name: "Use this route" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("Progress resets for this route; check-ins stay stored.");
    await page.getByRole("button", { name: "Keep current route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R1 ·");

    await r2.getByRole("button", { name: "Use this route" }).click();
    await page.getByRole("button", { name: "Switch route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R2");
    await expect(page.getByTestId("trip-km-progress")).toHaveText(/^0 \//);

    await page.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: "Use this route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R1 ·");
    await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
  });

  test("a stale open settings form cannot silently restore a route the partner switched", async ({ page, browser }) => {
    await openRoadTripAt(page);
    await page.getByRole("button", { name: "Trip settings" }).click();
    await page.getByLabel("3PMSF tyres").selectOption("yes");

    const partnerContext = await browser.newContext();
    const partner = await partnerContext.newPage();
    await loginViaKeypad(partner, "Marlena");
    await openRoadTripAt(partner);
    await partner.getByRole("article", { name: "R2", exact: true }).getByRole("button", { name: "Use this route" }).click();
    await expect(partner.getByTestId("route-name")).toContainText("R2");
    await partnerContext.close();

    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "Your partner changed the route" })).toBeVisible();
    await page.reload();
    await expect(page.getByTestId("route-name")).toContainText("R2");
    await page.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: "Use this route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R1 ·");
  });

  test("the seasonal badge follows the tyre setting", async ({ page }) => {
    await openRoadTripAt(page);
    const card = page.getByRole("article", { name: "R2", exact: true });
    await expect(card).toContainText("Compliance unverified");
    await page.getByRole("button", { name: "Trip settings" }).click();
    await page.getByLabel("3PMSF tyres").selectOption("no");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.")).toBeVisible();
    await expect(card).toContainText("Not compliant in this period");
    await page.getByLabel("3PMSF tyres").selectOption("unknown");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(card).toContainText("Compliance unverified");
  });

  test("a tapped check-in survives a reload and is visible to the other partner", async ({ page, browser }) => {
    await openRoadTripAt(page);
    await page.getByRole("button", { name: "We're at Sieradz" }).click();
    await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
    await page.reload();
    await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);

    const partnerContext = await browser.newContext();
    const partner = await partnerContext.newPage();
    await loginViaKeypad(partner, "Marlena");
    await openRoadTripAt(partner);
    await expect(partner.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
    await partnerContext.close();
  });

  test("keeps the expense log, protocols and pocket card, with suggested nights unbooked", async ({ page }) => {
    await switchWorkspace(page, "road-trip");
    await expect(page.getByText(/Fuel|Paliwo|⛽/i).first()).toBeVisible();
    await expect(page.getByTestId("overnight-1").getByText(/Suggested · not booked|Propozycja · bez rezerwacji/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Check-in QR Pass" })).toHaveCount(0);
    await expect(page.getByText(/IHG-99281-WAW|ACCOR-VAL-8831|HCG-GIR-4419/)).toHaveCount(0);

    await page.getByRole("button", { name: "🇫🇷 France" }).click();
    await expect(page.getByText(/Orange Emergency Call Box/i).first()).toBeVisible();

    await page.getByRole("button", { name: /Pocket Card|Karta Kieszonkowa/i }).first().click();
    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog.getByText(/Green Card|Insurance|Ubezpieczenie|Zielona Karta/i).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  });
});

import { test, expect, type Page } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace } from "./helpers/navigation";
import { resetTripState, setVehicleHeight } from "./helpers/trip_state";
import { mkdir, writeFile } from "node:fs/promises";

const ON_SCHEDULE = new Date("2026-11-03T09:00:00+01:00");
const DELAYED = new Date("2026-11-04T10:00:00+01:00");
const NEXT_MORNING = new Date("2026-11-05T10:00:00+01:00");
const BROWSER_EVIDENCE_TIMEOUT_MS = 120_000;
const REPLAN_JOURNEY_TIMEOUT_MS = 60_000;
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

  test("plans four days, flags a delay, holds a suggested stop and vetoes moving a locked hotel", async ({ page }) => {
    test.setTimeout(REPLAN_JOURNEY_TIMEOUT_MS);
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
    await expect(page.getByTestId("active-route-map")).toContainText("Last recorded position: 225 km");
    await expect(page.getByTestId("replan-banner")).toHaveCount(0);

    await openRoadTripAt(page, DELAYED);
    await page.getByRole("button", { name: "We're at Wrocław" }).click();
    await expect(page.getByTestId("replan-banner")).toBeVisible();
    await expect(page.getByTestId("plan-day-2")).toContainText("Karlsruhe");

    await page.getByTestId("replan-option-change_unlocked_stay").filter({ hasText: "Mulhouse" }).getByRole("button", { name: "Apply" }).click();
    await expect(page.getByTestId("plan-day-2")).toContainText("Mulhouse");
    await expect(page.getByTestId("plan-day-2-lock")).toHaveText("Tentative, not booked");
    await expect(page.getByTestId("active-route-map")).toContainText("Mulhouse · Tentative, not booked");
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
    await night.getByRole("button", { name: "Save as booked", exact: true }).click();
    await expect(night.getByText("Booked stay", { exact: true })).toBeVisible();
    await expect(page.getByTestId("active-route-map")).toContainText("Béziers · Booked");

    await openRoadTripAt(page, NEXT_MORNING);
    await page.getByRole("button", { name: "We're at Dresden" }).click();
    const blocked = page.getByTestId("replan-option-add_night");
    await expect(blocked).toContainText("A booked stay is in the way");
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
    await expect(page.getByTestId("active-route-map")).toHaveAttribute("data-route", "R1B");
    await page.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: "Use this route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R1 ·");
  });

  test("keeps all routes and both entry legs in sync with saved documents", async ({ page }) => {
    await openRoadTripAt(page);
    const map = page.getByTestId("active-route-map");
    await expect(map).toContainText("No recorded position");
    for (const routeId of ["R3", "R2", "R1B", "R1"]) {
      await page.getByRole("article", { name: routeId, exact: true }).getByRole("button", { name: "Use this route" }).click();
      await expect(map).toHaveAttribute("data-route", routeId);
      await page.getByRole("button", { name: "Pocket card (A4)", exact: true }).click();
      const card = page.getByRole("dialog");
      await expect(card).toContainText("No booked hotels");
      if (routeId === "R3") await expect(card).toContainText("CHF 40");
      else await expect(card).not.toContainText("CHF 40");
      await card.getByRole("button", { name: "Close", exact: true }).click();
    }
    await page.getByRole("button", { name: "Trip settings", exact: true }).click();
    await page.getByLabel("Road through Poland").selectOption("PL_A2");
    await page.getByRole("combobox", { name: /3PMSF/ }).selectOption("yes");
    await page.getByRole("button", { name: "Save settings", exact: true }).click();
    await expect(map).toHaveAttribute("data-entry", "PL_A2");
    await page.getByRole("button", { name: "Pocket card (A4)", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("Winter tyres with the mountain and snowflake symbol (3PMSF): Yes");
    await expect(page.getByRole("dialog")).toContainText("A2 via Poznań / Berlin");
    await page.getByRole("dialog").getByRole("button", { name: "Close", exact: true }).click();
    await page.getByLabel("Road through Poland").selectOption("PL_S8_A4");
    await page.getByRole("combobox", { name: /3PMSF/ }).selectOption("unknown");
    await page.getByRole("button", { name: "Save settings", exact: true }).click();
    await expect(map).toHaveAttribute("data-entry", "PL_S8_A4");
  });

  test("reopens documents with current bookings and keeps the folding card separate from the detailed itinerary", async ({ page }, testInfo) => {
    await setVehicleHeight(2);
    await openRoadTripAt(page);
    const night = page.getByTestId("overnight-1");
    await night.getByLabel("Hotel name").fill("W5 hotel");
    await night.getByLabel("Address", { exact: true }).fill("1 W5 Street");
    await night.getByLabel("Booking reference").fill("W5-BOOKED");
    await night.getByLabel("Garage height limit (m)").fill("2.05");
    await night.getByRole("button", { name: "Save as booked", exact: true }).click();
    await expect(night.getByText("Booked stay", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Pocket card (A4)", exact: true }).click();
    const card = page.getByRole("dialog");
    await expect(card).toContainText("W5 hotel");
    await expect(card).not.toContainText("W5-BOOKED");
    await expect(card).not.toContainText("1 W5 Street");
    await card.getByRole("button", { name: "Close", exact: true }).click();
    await page.getByRole("button", { name: "Emergency information (A4)", exact: true }).click();
    const dossier = page.getByTestId("emergency-dossier");
    await expect(dossier).toContainText("W5-BOOKED");
    await expect(dossier).toContainText("1 W5 Street");
    await expect(dossier).toContainText("Target arrival:");
    await expect(dossier).toContainText("Expected arrival in the saved plan:");
    await page.keyboard.press("Escape");
    await page.locator("header button:has(svg.lucide-layers)").first().click();
    const master = page.getByRole("dialog").first();
    const row = master.getByRole("listitem").filter({ has: page.getByRole("heading", { name: "Emergency information for the trip", exact: true }) });
    await row.locator("button:has(svg.lucide-eye)").click();
    await expect(page.getByTestId("emergency-dossier")).toContainText("W5-BOOKED");
    await page.getByRole("dialog", { name: "Document preview" }).getByRole("button", { name: "Zoom out", exact: true }).click();
    await page.emulateMedia({ media: "print" });
    await expect(page.getByTestId("emergency-dossier").locator("..")).toHaveCSS("transform", "none");
    const masterPdfPath = process.env.W5_CAPTURE_EVIDENCE === "1"
      ? ".scratch/roadmap-trip-planner/evidence/41-8/browser/master-dossier.pdf"
      : testInfo.outputPath("master-dossier.pdf");
    await page.pdf({ path: masterPdfPath, format: "A4", printBackground: true });
    await page.emulateMedia({ media: "screen" });
    await page.keyboard.press("Escape");
    await page.keyboard.press("Escape");
    await night.getByRole("button", { name: "Remove booking from the app", exact: true }).click();
    await page.getByRole("button", { name: "Pocket card (A4)", exact: true }).click();
    await expect(page.getByRole("dialog")).toContainText("No booked hotels");
    await expect(page.getByRole("dialog")).not.toContainText("W5 hotel");
    await page.keyboard.press("Escape");
  });

  test("measures mobile map controls and captures bilingual desktop/mobile print evidence", async ({ page }, testInfo) => {
    test.setTimeout(BROWSER_EVIDENCE_TIMEOUT_MS);
    const evidence = process.env.W5_CAPTURE_EVIDENCE === "1"
      ? ".scratch/roadmap-trip-planner/evidence/41-8/browser"
      : testInfo.outputPath("w5-reference");
    await mkdir(evidence, { recursive: true });
    const measurements = [];
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      for (const language of ["en", "pl"]) {
        await page.evaluate(value => localStorage.setItem("vlc_lang_pref", value), language);
        await openRoadTripAt(page);
        const map = page.getByTestId("active-route-map");
        await map.scrollIntoViewIfNeeded();
        await expect(map.locator(".leaflet-control-attribution")).toBeVisible();
        const controls = await map.locator("button, .leaflet-control-zoom a, .leaflet-marker-icon").evaluateAll(elements => elements.map(element => {
          const rect = element.getBoundingClientRect();
          return { label: element.getAttribute("aria-label") || element.getAttribute("title") || element.textContent, width: rect.width, height: rect.height };
        }));
        for (const control of controls) {
          expect(control.width).toBeGreaterThanOrEqual(44);
          expect(control.height).toBeGreaterThanOrEqual(44);
        }
        measurements.push({ width, language, controls });
        await page.screenshot({ path: `${evidence}/map-${width}-${language}.png` });
        await page.getByRole("button", { name: language === "en" ? "Pocket card (A4)" : "Karta podręczna (A4)", exact: true }).click();
        await expect(page.getByRole("dialog")).toContainText("S8 + A4");
        await page.screenshot({ path: `${evidence}/pocket-${width}-${language}.png` });
        const pocketPdf = await page.pdf({ path: `${evidence}/pocket-${width}-${language}.pdf`, format: "A4", printBackground: true });
        expect(pocketPdf.toString("latin1").match(/\/Type\s*\/Page\b/g)).toHaveLength(1);
        await page.keyboard.press("Escape");
        await page.getByRole("button", { name: language === "en" ? "Emergency information (A4)" : "Informacje awaryjne (A4)", exact: true }).click();
        await expect(page.getByTestId("emergency-dossier").locator('time[datetime="2026-11-06T15:00:00+01:00"]')).toBeVisible();
        await page.screenshot({ path: `${evidence}/dossier-${width}-${language}.png` });
        await page.pdf({ path: `${evidence}/dossier-${width}-${language}.pdf`, format: "A4", printBackground: true });
        await page.keyboard.press("Escape");
      }
    }
    await writeFile(`${evidence}/touch-targets.json`, JSON.stringify(measurements, null, 2));
  });

  test("progress belongs to the route it was checked in on and returns when switching back", async ({ page }) => {
    await openRoadTripAt(page);
    await page.getByRole("button", { name: "We're at Sieradz" }).click();
    await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
    await expect(page.getByTestId("active-route-map")).toContainText("Last recorded position: 225 km");

    const r2 = page.getByRole("article", { name: "R2", exact: true });
    await r2.getByRole("button", { name: "Use this route" }).click();
    await expect(page.getByRole("alertdialog")).toContainText("Progress starts again for this route. Saved positions are kept.");
    await page.getByRole("button", { name: "Keep current route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R1 ·");

    await r2.getByRole("button", { name: "Use this route" }).click();
    await page.getByRole("button", { name: "Switch route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R2");
    await expect(page.getByTestId("trip-km-progress")).toHaveText(/^0 \//);
    await expect(page.getByTestId("active-route-map")).toContainText("No recorded position");

    await page.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: "Use this route" }).click();
    await expect(page.getByTestId("route-name")).toContainText("R1 ·");
    await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
    await expect(page.getByTestId("active-route-map")).toContainText("Last recorded position: 225 km");
  });

  test("a stale open settings form cannot silently restore a route the partner switched", async ({ page, browser }) => {
    await openRoadTripAt(page);
    await page.getByRole("button", { name: "Trip settings" }).click();
    await page.getByLabel(/3PMSF/).selectOption("yes");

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
    await expect(card).toContainText("Winter equipment rules not checked");
    await page.getByRole("button", { name: "Trip settings" }).click();
    await page.getByLabel(/3PMSF/).selectOption("no");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(page.getByText("Settings saved.")).toBeVisible();
    await expect(card).toContainText("Does not meet the winter equipment rules for these dates");
    await page.getByLabel(/3PMSF/).selectOption("unknown");
    await page.getByRole("button", { name: "Save settings" }).click();
    await expect(card).toContainText("Winter equipment rules not checked");
  });

  test("a tapped check-in survives a reload and is visible to the other partner", async ({ page, browser }) => {
    await openRoadTripAt(page);
    await page.getByRole("button", { name: "We're at Sieradz" }).click();
    await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
    await expect(page.getByTestId("active-route-map")).toContainText("Last recorded position: 225 km");
    await page.reload();
    await expect(page.getByTestId("trip-km-progress")).toHaveText(SIERADZ_KM);
    await expect(page.getByTestId("active-route-map")).toContainText("Last recorded position: 225 km");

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
    await expect(page.getByTestId("overnight-1").getByText(/Tentative stop · not booked|Wstępny postój · bez rezerwacji/)).toBeVisible();
    await expect(page.getByRole("button", { name: "Hotel check-in card (QR)" })).toHaveCount(0);
    await expect(page.getByText(/IHG-99281-WAW|ACCOR-VAL-8831|HCG-GIR-4419/)).toHaveCount(0);

    await page.getByRole("button", { name: "France", exact: true }).click();
    await expect(page.getByText(/orange emergency phone/i).first()).toBeVisible();

    await page.getByRole("button", { name: /Pocket Card|Karta Kieszonkowa/i }).first().click();
    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog.getByText(/Green Card|Insurance|Ubezpieczenie|Zielona Karta/i).first()).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
  });
});

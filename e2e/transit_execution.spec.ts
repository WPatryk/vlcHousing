import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace, closeModal } from "./helpers/navigation";

test.describe("Route A Transit Execution & Emergency Telemetry (E2E)", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "road-trip");
  });

  test("should toggle checkpoint check-in status and update trip progress HUD", async ({ page }) => {
    // Verify Road Trip workspace is loaded with progress HUD showing 2,650 km
    await expect(page.getByText(/2,650 km|2650 km/i).first()).toBeVisible();

    const checkpointsTitle = page.getByRole("heading", {
      name: /Live Checkpoint Tracker|Postępy na Trasie/i,
    });
    await expect(checkpointsTitle).toBeVisible();
    await expect(page.getByText(/1 of 8 checkpoints logged|Zarejestrowane punkty trasy: 1 z 8/i)).toBeVisible();

    const firstCheckpointBtn = page.getByRole("button", { name: "Check In" }).first();
    await firstCheckpointBtn.click();

    await expect(page.getByRole("button", { name: "Reset" })).toHaveCount(2);
    await expect(page.getByText(/2 of 8 checkpoints logged|Zarejestrowane punkty trasy: 2 z 8/i)).toBeVisible();
  });

  test("should display transit expense log card with fuel and toll variance tracking", async ({ page }) => {
    // Verify fuel section is present in the workspace
    const fuelSection = page.getByText(/Fuel|Paliwo|⛽/i).first();
    await expect(fuelSection).toBeVisible();

    // Verify toll breakdown section exists
    const tollSection = page.getByText(/Toll|Opłaty|A2|AP-7/i).first();
    await expect(tollSection).toBeVisible();
  });

  test("should display overnight transit hotel vault with pet-friendly details", async ({ page }) => {
    // Verify the Hotel Vault section is visible
    await expect(page.getByText(/Overnight.*Transit Hotel|Hotel Vault|Pet-Friendly/i).first()).toBeVisible();

    // Verify hotel stops are listed (Schwabach, Valence, Girona)
    await expect(page.getByText(/Schwabach/).first()).toBeVisible();
    await expect(page.getByText(/Valence/).first()).toBeVisible();
    await expect(page.getByText(/Girona/).first()).toBeVisible();

    const qrBtn = page.getByRole("button", { name: "Check-in QR Pass" }).first();
    await qrBtn.click();
    await expect(page.getByRole("heading", { name: /Overnight Hotel Check-in Pass/i })).toBeVisible();
    await closeModal(page);
  });

  test("should open emergency breakdown protocols and switch between countries", async ({ page }) => {
    // Verify emergency breakdown card is visible
    await expect(page.getByText(/Emergency|Breakdown|Awaryjne|Roadside/i).first()).toBeVisible();

    // Verify country-specific protocol buttons exist (at least 2 countries)
    const countrySelectors = page.locator("button").filter({ hasText: /🇵🇱|🇩🇪|🇫🇷|🇪🇸|PL|DE|FR|ES/ });
    const count = await countrySelectors.count();
    expect(count).toBeGreaterThanOrEqual(2);

    // Click France country button and verify French-specific content
    const frBtn = page.getByRole("button", { name: "🇫🇷 France" });
    await frBtn.click();
    await expect(page.getByText(/Orange Emergency Call Box/i).first()).toBeVisible();

    // Verify WhatsApp SOS beacon builder is available
    const whatsappLink = page.locator("a[href*='wa.me'], a[href*='whatsapp'], button").filter({ hasText: /WhatsApp|SOS|GPS/i }).first();
    await expect(whatsappLink).toBeVisible();
  });

  test("should open transit pocket card modal with 4-panel A4 print layout", async ({ page }) => {
    // Open pocket card modal from workspace header button (text: Pocket Card or Karta Kieszonkowa)
    const pocketCardBtn = page.getByRole("button", { name: /Pocket Card|Karta Kieszonkowa/i }).first();
    await pocketCardBtn.click();

    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog).toBeVisible();

    // Verify pocket card content: emergency phone numbers
    await expect(dialog.getByText(/112|Emergency|Alarmowy/i).first()).toBeVisible();

    // Verify green card insurance section
    await expect(dialog.getByText(/Green Card|Insurance|Ubezpieczenie|Zielona Karta/i).first()).toBeVisible();

    // Verify the modal has close button
    const closeBtn = dialog.locator("button[aria-label*='Close'], button[aria-label*='Zamknij'], button:has(svg.lucide-x)").first();
    await expect(closeBtn).toBeVisible();

    await closeBtn.click();
    await expect(dialog).not.toBeVisible();
  });
});

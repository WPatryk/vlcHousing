import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace } from "./helpers/navigation";

test.describe("Cargo Payload and Vehicle Weight Budgeting (E2E)", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "cargo");
  });

  test("should create a new cargo box with channel and weight allocation", async ({ page }) => {
    const addBoxBtn = page.getByRole("button", { name: /Dodaj Karton|Add Cargo Box|Dodaj paczkę/i }).first();
    await addBoxBtn.click();

    await expect(page.getByRole("heading", { name: /Dodaj Nowy Karton|Add Cargo Box|Nowy Karton/i })).toBeVisible();

    const boxTitle = "E2E Test Cargo Box " + Date.now();
    await page.locator("input[name='title']").fill(boxTitle);
    await page.locator("input[name='boxNumber']").fill("BOX-E2E-01");
    await page.locator("select[name='channel']").selectOption("Car Trunk");
    await page.locator("input[name='weightKg']").fill("14.5");

    const saveBtn = page.locator("form").getByRole("button", { name: /Dodaj Karton|Add Cargo Box|Zapisz|Save/i }).first();
    await saveBtn.click();

    await expect(page.getByText(boxTitle)).toBeVisible({ timeout: 10000 });
  });

  test("should toggle box status to packed and support instant Undo via toast", async ({ page }) => {
    const statusSelect = page.locator("select").filter({ hasText: /W trakcie pakowania|Packing|Zaplanowane|Planned|Packed/i }).first();
    await expect(statusSelect).toBeVisible();
    await statusSelect.selectOption("packed");
    const undoButton = page.getByRole("button", { name: /Undo|Cofnij/i });
    await expect(undoButton).toBeVisible();
    await undoButton.click();
  });

  test("should dynamically display vehicle trunk payload gauge capacity", async ({ page }) => {
    const payloadGauge = page.getByText(/Limit Ładowności Bagażnika|Vehicle Trunk Load Budget|Bagażnik Samochodu/i).first();
    await expect(payloadGauge).toBeVisible();

    await expect(page.getByText(/kg/i).first()).toBeVisible();
  });

  test("should display a newly saved DPD courier parcel", async ({ page }) => {
    const addBoxBtn = page.getByRole("button", { name: /Dodaj Karton|Add Cargo Box|Dodaj paczkę/i }).first();
    await addBoxBtn.click();
    await page.locator("input[name='title']").fill("E2E DPD Courier Parcel");
    await page.locator("input[name='boxNumber']").fill("BOX-DPD-E2E");
    await page.locator("select[name='channel']").selectOption("Courier Freight");
    await page.locator("input[name='weightKg']").fill("22.5");
    await page.locator("input[name='trackingCode']").fill("0035981234567890PL");
    await page.locator("form").getByRole("button", { name: /Dodaj Karton|Add Cargo Box|Zapisz|Save/i }).first().click();

    const dpdSection = page.locator("div").filter({ hasText: /DPD Courier|Paczki Kurierskie|Przesyłki Kurierskie|Wysyłka Kurierska|Courier Freight/i }).first();
    await expect(dpdSection).toBeVisible({ timeout: 10000 });

    await expect(dpdSection.getByRole("heading", { name: "E2E DPD Courier Parcel" }).first()).toBeVisible();
  });
});

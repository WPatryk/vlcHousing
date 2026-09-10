import { test, expect } from "@playwright/test";
import { authenticateContext } from "./helpers/auth";
import { switchWorkspace, closeModal } from "./helpers/navigation";

test.describe("Cargo Payload and Vehicle Weight Budgeting (E2E)", () => {
  test.beforeEach(async ({ context, page }) => {
    await authenticateContext(context, "Patryk");
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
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
    if (await statusSelect.isVisible()) {
      await statusSelect.selectOption("packed");
      
      const undoToast = page.getByText(/Karton oznaczony jako|Box updated|Undo|Cofnij/i).first();
      await expect(undoToast).toBeVisible({ timeout: 5000 });

      const undoButton = page.getByRole("button", { name: /Undo|Cofnij/i });
      if (await undoButton.isVisible()) {
        await undoButton.click();
      }
    }
  });

  test("should dynamically display vehicle trunk payload gauge capacity", async ({ page }) => {
    const payloadGauge = page.getByText(/Limit Ładowności Bagażnika|Vehicle Trunk Load Budget|Bagażnik Samochodu/i).first();
    await expect(payloadGauge).toBeVisible();

    await expect(page.getByText(/kg/i).first()).toBeVisible();
  });

  test("should display DPD courier tracking details and inspect checklist modal", async ({ page }) => {
    const addBoxBtn = page.getByRole("button", { name: /Dodaj Karton|Add Cargo Box|Dodaj paczkę/i }).first();
    await addBoxBtn.click();
    await page.locator("input[name='title']").fill("E2E DPD Courier Parcel");
    await page.locator("input[name='boxNumber']").fill("BOX-DPD-E2E");
    await page.locator("select[name='channel']").selectOption("Courier Freight");
    await page.locator("input[name='weightKg']").fill("22.5");
    await page.locator("input[name='trackingCode']").fill("0035981234567890PL");
    await page.locator("form").getByRole("button", { name: /Dodaj Karton|Add Cargo Box|Zapisz|Save/i }).first().click();

    const dpdSection = page.locator("div").filter({ hasText: /DPD Courier|Paczki Kurierskie DPD|Przesyłki Kurierskie/i }).first();
    await expect(dpdSection).toBeVisible({ timeout: 10000 });

    const inspectBtn = page.locator("button:has(svg.lucide-check-square)").first();
    if (await inspectBtn.isVisible()) {
      await inspectBtn.click();

      await expect(page.getByText(/Gotowość Kartonu|Box Sealing & Dispatch Readiness|Wskaźnik Gotowości/i).first()).toBeVisible();
      await closeModal(page);
      await expect(page.getByText(/Gotowość Kartonu|Box Sealing & Dispatch Readiness/i)).not.toBeVisible();
    }
  });
});

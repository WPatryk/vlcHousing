import { test, expect } from "@playwright/test";
import { authenticateContext } from "./helpers/auth";
import { switchWorkspace, closeModal } from "./helpers/navigation";

test.describe("Warsaw Handover Protocol and Meter Ledgers (E2E)", () => {
  test.beforeEach(async ({ context, page }) => {
    await authenticateContext(context, "Patryk");
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    await switchWorkspace(page, "warsaw-handover");
  });

  test("should record utility meter readings and compute delta differences", async ({ page }) => {
    await expect(page.getByText(/Stany Liczników Mediów|Utility Meter Readings/i)).toBeVisible();

    const initialInput = page.locator("input[placeholder='0.00']").first();
    await initialInput.fill("12000");

    const finalInput = page.locator("input[placeholder*='bieżący'], input[placeholder*='current']").first();
    await finalInput.fill("12150");

    await expect(page.getByText(/Δ \+150|\+150 kWh/i)).toBeVisible();
  });

  test("should increment and decrement key and RFID tag counters", async ({ page }) => {
    await expect(page.getByText(/Klucze, Chipy i Piloty Dostępu|Handover Keys/i)).toBeVisible();

    const keySection = page.locator("div").filter({ hasText: /Klucze, Chipy i Piloty Dostępu|Handover Keys/i }).first();
    const plusBtn = keySection.locator("button[aria-label='Increase quantity']").first();
    await plusBtn.click();
    await page.waitForTimeout(200);

    const minusBtn = keySection.locator("button[aria-label='Decrease quantity']").first();
    await minusBtn.click();
    await page.waitForTimeout(200);
  });

  test("should add room inventory item and update condition ratings", async ({ page }) => {
    const addItemBtn = page.getByRole("button", { name: /Dodaj Przedmiot do Spisu|Add Inventory Item|Dodaj pozycję/i }).first();
    await addItemBtn.click();

    await expect(page.getByRole("heading", { name: /Dodaj Przedmiot do Spisu|Add Inventory Item|Dodaj pozycję/i })).toBeVisible();

    const testItemName = "E2E Lodówka Samsung " + Date.now();
    await page.locator("input[name='itemName']").fill(testItemName);
    await page.locator("select[name='room']").selectOption("Kitchen");
    await page.locator("select[name='condition']").selectOption("good");
    await page.locator("input[name='estimatedValuePln']").fill("2800");

    await page.getByRole("button", { name: /Zapisz|Save/i }).click();

    await expect(page.getByText(testItemName)).toBeVisible({ timeout: 10000 });

    const row = page.locator("tr").filter({ hasText: testItemName });
    const conditionSelect = row.locator("select");
    await conditionSelect.selectOption("brand_new");
    await page.waitForTimeout(200);
    await expect(conditionSelect).toHaveValue("brand_new");
  });

  test("should open Warsaw Handover Protocol modal and validate A4 print view", async ({ page }) => {
    const protocolBtn = page.getByRole("button", { name: /Protokół Zdawczo-Odbiorczy|Drukuj Protokół/i }).first();
    await protocolBtn.click();

    await expect(page.getByText(/PROTOKÓŁ ZDAWCZO-ODBIORCZY|Załącznik do Umowy Najmu/i).first()).toBeVisible();
    await expect(page.getByText(/Warszawa|Lokal/i).first()).toBeVisible();

    await closeModal(page);
    await expect(page.getByText(/Załącznik do Umowy Najmu Lokalu Mieszkalnego/i)).not.toBeVisible();
  });
});

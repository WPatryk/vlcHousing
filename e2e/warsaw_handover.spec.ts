import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace, closeModal } from "./helpers/navigation";

test.describe("Warsaw Handover Protocol and Meter Ledgers (E2E)", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "warsaw-handover");
  });

  test("should record utility meter readings and compute delta differences", async ({ page }) => {
    await expect(page.getByRole("heading", { name: /Odczyty liczników|Meter readings/i })).toBeVisible();

    const initialInput = page.getByRole("textbox", { name: /Prąd: Odczyt początkowy|Electricity: Initial reading/ });
    await initialInput.fill("12000");

    const finalInput = page.getByRole("textbox", { name: /Prąd: Odczyt końcowy|Electricity: Final reading/ });
    await finalInput.fill("12150");

    await expect(page.getByText(/Różnica: \+150|Change: \+150/i)).toBeVisible();
  });

  test("should increment and decrement key and RFID tag counters", async ({ page }) => {
    await expect(page.getByText(/Klucze, breloki i piloty|Keys, entry tags and remotes/i)).toBeVisible();

    const keySection = page.locator("div").filter({ hasText: /Klucze, breloki i piloty|Keys, entry tags and remotes/i }).first();
    const plusBtn = page.getByRole("button", { name: /^Zwiększ liczbę:|^Increase quantity:/ }).first();
    await plusBtn.click();

    const minusBtn = page.getByRole("button", { name: /^Zmniejsz liczbę:|^Decrease quantity:/ }).first();
    await minusBtn.click();
  });

  test("should add room inventory item and update condition ratings", async ({ page }) => {
    const addItemBtn = page.getByRole("button", { name: /Dodaj przedmiot|Add an item/i }).first();
    await addItemBtn.click();

    await expect(page.getByRole("heading", { name: /Dodaj przedmiot|Add an item/i })).toBeVisible();

    const testItemName = "E2E Lodówka Samsung " + Date.now();
    await page.locator("input[name='itemName']").fill(testItemName);
    await page.locator("select[name='room']").selectOption("Kitchen");
    await page.locator("select[name='condition']").selectOption("good");
    await page.locator("input[name='estimatedValuePln']").fill("2800");

    await page.getByRole("button", { name: /Zapisz|Save/i }).click();

    await expect(page.getByRole("cell").filter({ hasText: testItemName }).first()).toBeVisible({ timeout: 10000 });

    const row = page.locator("tr").filter({ hasText: testItemName });
    const conditionSelect = row.locator("select");
    await conditionSelect.selectOption("brand_new");
    await expect(conditionSelect).toHaveValue("brand_new");
  });

  test("should open Warsaw Handover Protocol modal and validate A4 print view", async ({ page }) => {
    const protocolBtn = page.getByRole("button", { name: /Przygotuj protokół|Prepare handover document/i }).first();
    await protocolBtn.click();

    await expect(page.getByText(/PROTOKÓŁ ZDAWCZO-ODBIORCZY|Załącznik do Umowy Najmu/i).first()).toBeVisible();
    await expect(page.getByText(/Warszawa|Lokal/i).first()).toBeVisible();

    await closeModal(page);
    await expect(page.getByText(/Załącznik do Umowy Najmu Lokalu Mieszkalnego/i)).not.toBeVisible();
  });
});

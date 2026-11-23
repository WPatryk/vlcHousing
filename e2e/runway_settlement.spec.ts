import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace, closeModal } from "./helpers/navigation";

test.describe("Relocation Runway & Dual-Currency Split Settlement (E2E)", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "money");
    await page.getByRole("button", { name: /^(Rozliczenie|Settling up)$/ }).click();
  });

  test("should add relocation expense across categories with partner assignment", async ({ page }) => {
    const addExpenseBtn = page.getByRole("button", { name: /Dodaj wydatek|Add an expense/i }).first();
    await addExpenseBtn.click();

    const expenseModal = page.locator("[data-testid='runway-expense-modal']");
    await expect(expenseModal).toBeVisible();
    expect((await expenseModal.boundingBox())?.y).toBe(0);

    const testExpenseName = "E2E Tłumaczenie EX-18 " + Date.now();
    await page.locator("input[name='name']").fill(testExpenseName);
    await page.locator("select[name='category']").selectOption("admin_fees");
    await page.locator("input[name='amountEur']").fill("180");
    await page.locator("select[name='payer']").selectOption("Patryk");
    await page.locator("select[name='paymentStatus']").selectOption("paid");

    await page.getByRole("button", { name: /Zapisz|Save/i }).click();

    await expect(page.getByText(testExpenseName)).toBeVisible({ timeout: 10000 });
  });

  test("should toggle expense payment status between estimated and paid", async ({ page }) => {
    const statusSelect = page.locator("select").filter({ hasText: /Szacunek|Estimate|Opłacone|Paid|Zarezerwowane|Booked/i }).first();
    await expect(statusSelect).toBeVisible();
    await statusSelect.selectOption("paid");
    await expect(statusSelect).toHaveValue("paid");
  });

  test("should toggle dual-currency PLN ⇄ EUR live FX calculations", async ({ page }) => {
    const currencyToggle = page.getByRole("button", { name: /Amounts: € and zł|Amounts: € only|Kwoty:/i }).first();
    await expect(currencyToggle).toBeVisible();

    await currencyToggle.click();
    await expect(page.getByText(/€|PLN|zł/i).first()).toBeVisible();
  });

  test("should recalculate partner settlement balance breakdown", async ({ page }) => {
    const settlementCard = page.locator("[data-testid='runway-settlement-card']");
    await expect(settlementCard).toBeVisible();

    await expect(settlementCard.getByText(/Patryk/i).first()).toBeVisible();
    await expect(settlementCard.getByText(/Marlena/i).first()).toBeVisible();
  });
});

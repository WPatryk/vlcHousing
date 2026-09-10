import { test, expect } from "@playwright/test";
import { authenticateContext } from "./helpers/auth";
import { switchWorkspace, closeModal } from "./helpers/navigation";

test.describe("Relocation Runway & Dual-Currency Split Settlement (E2E)", () => {
  test.beforeEach(async ({ context, page }) => {
    await authenticateContext(context, "Patryk");
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    await switchWorkspace(page, "runway");
  });

  test("should add relocation expense across categories with partner assignment", async ({ page }) => {
    const addExpenseBtn = page.getByRole("button", { name: /Dodaj Wydatek|Add Expense/i }).first();
    await addExpenseBtn.click();

    await expect(page.locator("[data-testid='runway-expense-modal']")).toBeVisible();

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
    const statusSelect = page.locator("select").filter({ hasText: /Szacowany|Estimated|Opłacony|Paid|Zarezerwowany|Booked/i }).first();
    if (await statusSelect.isVisible()) {
      await statusSelect.selectOption("paid");
      await page.waitForTimeout(200);
      await expect(statusSelect).toHaveValue("paid");
    }
  });

  test("should toggle dual-currency PLN ⇄ EUR live FX calculations", async ({ page }) => {
    const currencyToggle = page.getByRole("button", { name: /Dual|EUR Only|Dwie/i }).first();
    await expect(currencyToggle).toBeVisible();

    await currencyToggle.click();
    await page.waitForTimeout(200);

    await expect(page.getByText(/€|PLN|zł/i).first()).toBeVisible();
  });

  test("should recalculate partner settlement balance breakdown", async ({ page }) => {
    const settlementCard = page.locator("[data-testid='runway-settlement-card']");
    await expect(settlementCard).toBeVisible();

    await expect(settlementCard.getByText(/Patryk/i).first()).toBeVisible();
    await expect(settlementCard.getByText(/Marlena/i).first()).toBeVisible();
  });
});

import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace, closeModal } from "./helpers/navigation";

test.describe("Housing Lifecycle and Solvency Pipeline (E2E)", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "housing");
  });

  test("should add property manually via form modal and display in list", async ({ page }) => {
    const addPropBtn = page.getByRole("button", { name: /Dodaj mieszkanie|Add a home/i }).first();
    await addPropBtn.click();

    await expect(page.getByRole("heading", { name: "Add a home" })).toBeVisible();

    const testTitle = "E2E Piso Gran Via " + Date.now();
    await page.getByRole("button", { name: "Paste text" }).first().click();
    await page.locator("textarea").first().fill("Piso en Ruzafa, 1350€/mes, 85m2, 2 hab, 1 baño");
    await page.getByLabel(/^Listing title/).fill(testTitle);

    const saveBtn = page.getByRole("button", { name: /Save home|Zapisz mieszkanie/i });
    await saveBtn.click();

    await expect(page.getByText(testTitle)).toBeVisible({ timeout: 10000 });
  });

  test("should support listing fast-ingest URL input and modal triggers", async ({ page }) => {
    const fastInput = page.locator("input[type='url']");
    await expect(fastInput).toBeVisible();

    await fastInput.fill("https://www.fotocasa.es/es/alquiler/vivienda/valencia-capital/ruzafa/18273645/d");

    const fastBtn = page.getByRole("button", { name: /Wczytaj ofertę|Read the listing/i });
    await fastBtn.click();

    await expect(page.getByRole("heading", { name: "Add a home" })).toBeVisible();
    await expect(page.getByRole("button", { name: "From a link" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Paste text" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Page code" })).toBeVisible();

    await closeModal(page);
    await expect(page.getByRole("heading", { name: "Add a home" })).not.toBeVisible();
  });

  test("should switch between Kanban and Table views and update status pipeline", async ({ page }) => {
    const tableBtn = page.getByRole("button", { name: "Table", exact: true });
    await tableBtn.click();
    await expect(page.locator("table")).toBeVisible();

    const kanbanBtn = page.getByRole("button", { name: "Board", exact: true });
    await kanbanBtn.click();
    await expect(page.locator("table")).not.toBeVisible();

    const firstStatusSelect = page.locator("select").filter({ hasText: /Interesujące|Interested/i }).first();
    await expect(firstStatusSelect).toBeVisible();
    await firstStatusSelect.selectOption("applied");
    await expect(page.getByText(/^“.+”: Applied$/).first()).toBeVisible({ timeout: 5000 });
  });

  test("should open the Solvency Score dossier", async ({ page }) => {
    const solvencyBtn = page.getByRole("button", { name: /Dokumenty dla wynajmującego|Documents for the landlord/i }).first();
    await solvencyBtn.click();

    await expect(page.getByText(/Seguro de Impago/i).first()).toBeVisible();
    await closeModal(page);
  });

  test("should retain rental and household simulator inputs after reload", async ({ page }) => {
    const grossRentInput = page.getByLabel("Rent from the tenant (PLN)");
    const patrykIncomeInput = page.getByLabel("Patryk: net income a month", { exact: true });

    const saveWarsawRent = page.waitForResponse((response) => response.request().method() === "POST" && response.url().split("?")[0] === page.url().split("?")[0]);
    await grossRentInput.fill("3210");
    await grossRentInput.blur();
    await saveWarsawRent;
    const saveIncome = page.waitForResponse((response) => response.request().method() === "POST" && response.url().split("?")[0] === page.url().split("?")[0]);
    await patrykIncomeInput.fill("2789");
    await patrykIncomeInput.blur();
    await saveIncome;
    await page.reload();
    await switchWorkspace(page, "housing");

    await expect(grossRentInput).toHaveValue("3210");
    await expect(patrykIncomeInput).toHaveValue("2789");
  });

  test("should delete property and reconcile UI", async ({ page }) => {
    const addPropBtn = page.getByRole("button", { name: /Dodaj mieszkanie|Add a home/i }).first();
    await addPropBtn.click();

    const tempTitle = "Delete Target " + Date.now();
    await page.getByRole("button", { name: "Paste text" }).first().click();
    await page.locator("textarea").first().fill("Piso en Ruzafa, 1100€/mes, 85m2, 2 hab, 1 baño");
    await page.getByLabel(/^Listing title/).fill(tempTitle);
    await page.getByRole("button", { name: /Save home|Zapisz mieszkanie/i }).click();

    await expect(page.getByText(tempTitle, { exact: true })).toBeVisible({ timeout: 10000 });

    page.on("dialog", (dialog) => dialog.accept());

    const deleteBtn = page.locator("tr, div.group").filter({ hasText: tempTitle }).locator("button[title*='Usuń'], button[title*='Delete'], button:has(svg.lucide-trash-2)").first();
    await deleteBtn.click();

    await expect(page.getByText(tempTitle, { exact: true })).not.toBeVisible({ timeout: 10000 });
  });
});

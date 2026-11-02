import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace, closeModal } from "./helpers/navigation";

test.describe("Multi-Channel Property Ingestion & Viewing Sync (E2E)", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "housing");
  });

  test("should parse raw snippet text and populate candidate form fields", async ({ page }) => {
    // Open property ingestion modal
    const addBtn = page.getByRole("button", { name: /Dodaj mieszkanie|Add a home/i }).first();
    await addBtn.click();

    await expect(page.getByRole("heading", { name: "Add a home" })).toBeVisible();

    // Switch to the text tab, which accepts pasted listing text.
    const snippetTab = page.getByRole("button", { name: "Paste text" });
    await snippetTab.click();

    // Paste sample listing text into the textarea
    const snippetInput = page.locator("textarea").first();
    await expect(snippetInput).toBeVisible();
    await snippetInput.fill("Piso en Ruzafa, 1200€/mes, 85m2, 2 hab, 1 baño, amueblado, exterior, ascensor, fianza 1 mes");

    const parseBtn = page.getByRole("button", { name: "Read the text again" });
    await parseBtn.click();

    // Verify the parser populated the rent field from the pasted listing.
    const priceInput = page.getByLabel(/^Rent \(€ a month\)/);
    await expect(priceInput).toHaveValue("1200");

    await closeModal(page);
  });

  test("should display the pasted text and image tab in the add-a-home dialog", async ({ page }) => {
    // Open ingestion modal
    const addBtn = page.getByRole("button", { name: /Dodaj mieszkanie|Add a home/i }).first();
    await addBtn.click();

    await expect(page.getByRole("heading", { name: "Add a home" })).toBeVisible();

    // Switch to the pasted text and image tab
    const ocrTab = page.getByRole("button", { name: "Paste text" });
    await ocrTab.click();

    // Verify the tab content is displayed
    const ocrContent = page.getByText("Or paste the listing text:");
    await expect(ocrContent).toBeVisible();

    await closeModal(page);
  });

  test("should schedule property viewing and verify status update", async ({ page }) => {
    await page.getByRole("button", { name: "Schedule a viewing" }).first().click();

    await expect(page.getByRole("heading", { name: "Schedule a viewing" })).toBeVisible();
    await page.getByRole("button", { name: "Save viewing" }).click();
    await expect(page.getByText(/^Viewing saved: /)).toBeVisible();
  });

  test("should open LAU Contract Auditor modal and validate compliance evaluation", async ({ page }) => {
    // Open the rental contract check from the housing header
    const lauBtn = page.getByRole("button", { name: "Check a rental contract", exact: true }).first();
    await lauBtn.click();

    await expect(page.getByRole("heading", { name: "Check a rental contract" })).toBeVisible();
    await expect(page.getByText("Agency fee charged to you (€)")).toBeVisible();
    await expect(page.getByText("Deposit (fianza, months)")).toBeVisible();
    await expect(page.getByText(/Rent updates capped by official statutory index.*IRAV/i)).toBeVisible();

    await closeModal(page);
  });

  test("should support table view bulk selection and deletion of multiple properties", async ({ page }) => {
    // Create 2 test properties
    const titles: string[] = [];
    for (let i = 0; i < 2; i++) {
      const addBtn = page.getByRole("button", { name: /Dodaj mieszkanie|Add a home/i }).first();
      await addBtn.click();

      const title = `Bulk Delete Test ${i} ${Date.now()}`;
      titles.push(title);
      await page.getByRole("button", { name: "Paste text" }).click();
      await page.locator("textarea").first().fill("Piso en Ruzafa, 1200€/mes, 85m2, 2 hab, 1 baño");
      await page.getByLabel(/^Listing title/).fill(title);
      await page.getByRole("button", { name: /Save home|Zapisz mieszkanie/i }).click();
      await expect(page.getByText(title, { exact: true })).toBeVisible({ timeout: 10000 });
    }

    // Switch to Table view
    const tableBtn = page.getByRole("button", { name: "Table", exact: true });
    await tableBtn.click();
    await expect(page.locator("table")).toBeVisible();

    // Select the checkboxes for created properties
    for (const title of titles) {
      const row = page.locator("tr").filter({ hasText: title });
      const checkbox = row.locator("input[type='checkbox']").first();
      await checkbox.check();
      await expect(checkbox).toBeChecked();
    }

    // Click bulk delete button
    page.on("dialog", (d) => d.accept());
    const bulkDeleteBtn = page.getByRole("button", { name: /Delete selected|Usuń zaznaczone/i }).first();
    await bulkDeleteBtn.click();

    for (const title of titles) {
      await expect(page.getByText(title, { exact: true })).not.toBeVisible({ timeout: 10000 });
    }
  });
});

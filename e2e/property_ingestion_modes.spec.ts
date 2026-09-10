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
    const addBtn = page.getByRole("button", { name: /Dodaj Mieszkanie|Dodaj ofertę|Add Property/i }).first();
    await addBtn.click();

    await expect(page.getByText("Multi-Channel Property Ingestion Engine")).toBeVisible();

    // Switch to the OCR tab, which accepts raw listing text as a clipboard fallback.
    const snippetTab = page.getByRole("button", { name: /Screenshot OCR/i }).first();
    await snippetTab.click();
    await page.waitForTimeout(200);

    // Paste sample listing text into the textarea
    const snippetInput = page.locator("textarea").first();
    await expect(snippetInput).toBeVisible();
    await snippetInput.fill("Piso en Ruzafa, 1200€/mes, 85m2, 2 hab, 1 baño, amueblado, exterior, ascensor, fianza 1 mes");

    const parseBtn = page.getByRole("button", { name: /Re-parse Text/i });
    await parseBtn.click();
    await page.waitForTimeout(500);

    // Verify the parser populated the rent field from the pasted listing.
    const priceInput = page.getByText("Monthly Rent (€) *", { exact: true }).locator("..").locator("input");
    await expect(priceInput).toHaveValue("1200");

    await closeModal(page);
  });

  test("should display OCR screenshot ingestion tab in ingestion modal", async ({ page }) => {
    // Open ingestion modal
    const addBtn = page.getByRole("button", { name: /Dodaj Mieszkanie|Dodaj ofertę|Add Property/i }).first();
    await addBtn.click();

    await expect(page.getByText("Multi-Channel Property Ingestion Engine")).toBeVisible();

    // Switch to OCR / Screenshot tab
    const ocrTab = page.getByRole("button", { name: /Screenshot OCR/i }).first();
    await ocrTab.click();
    await page.waitForTimeout(200);

    // Verify OCR tab content is displayed
    const ocrContent = page.getByText("Or Paste Listing Text Snippet:");
    await expect(ocrContent).toBeVisible();

    await closeModal(page);
  });

  test("should schedule property viewing and verify status update", async ({ page }) => {
    await page.getByRole("button", { name: "Schedule Viewing" }).first().click();

    await expect(page.getByRole("heading", { name: /Schedule Valencia Property Viewing/i })).toBeVisible();
    await page.getByRole("button", { name: "Schedule Viewing" }).last().click();
    await expect(page.getByText(/Viewing scheduled for/i)).toBeVisible();
  });

  test("should open LAU Contract Auditor modal and validate compliance evaluation", async ({ page }) => {
    // Open LAU Auditor modal from Housing header (text: "Audyt LAU" or "LAU Audit")
    const lauBtn = page.getByRole("button", { name: "LAU Contract Audit", exact: true }).first();
    await lauBtn.click();

    await expect(page.getByRole("heading", { name: /Valencia Rental Contract.*LAU 12\/2023 Auditor/i })).toBeVisible();
    await expect(page.getByText(/Agency Fee Charged to Tenant/i)).toBeVisible();
    await expect(page.getByText(/Fianza \(Months\)/i)).toBeVisible();
    await expect(page.getByText(/Rent updates capped by official statutory index.*IRAV/i)).toBeVisible();

    await closeModal(page);
  });

  test("should support table view bulk selection and deletion of multiple properties", async ({ page }) => {
    // Create 2 test properties
    const titles: string[] = [];
    for (let i = 0; i < 2; i++) {
      const addBtn = page.getByRole("button", { name: /Dodaj Mieszkanie|Dodaj ofertę|Add Property/i }).first();
      await addBtn.click();

      const title = `Bulk Delete Test ${i} ${Date.now()}`;
      titles.push(title);
      await page.getByRole("button", { name: /Screenshot OCR/i }).first().click();
      await page.locator("textarea").first().fill("Piso en Ruzafa, 1200€/mes, 85m2, 2 hab, 1 baño");
      await page.locator("input[placeholder*='Luminoso']").fill(title);
      await page.getByRole("button", { name: /Save to Candidate Properties|Zapisz/i }).click();
      await expect(page.getByText(title, { exact: true })).toBeVisible({ timeout: 10000 });
    }

    // Switch to Table view
    const tableBtn = page.locator("button[title='Table View']");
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
    const bulkDeleteBtn = page.getByRole("button", { name: /Delete Selected|Usuń Zaznaczone|Bulk Delete/i }).first();
    await bulkDeleteBtn.click();

    for (const title of titles) {
      await expect(page.getByText(title, { exact: true })).not.toBeVisible({ timeout: 10000 });
    }
  });
});

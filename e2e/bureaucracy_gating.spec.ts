import { test, expect, type Page } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace, closeModal } from "./helpers/navigation";

const openTools = async (page: Page) => page.locator("main summary").filter({ hasText: /^(Tools|Narzędzia)$/ }).click();

test.describe("Valencia paperwork printouts and tools on Documents (E2E)", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "papers");
  });

  test("should navigate Cita Previa modal tabs: Padrón, EX-18, and Tasa 790 Code 012", async ({ page }) => {
    // Open the padrón printout from its row
    await page.getByRole("button", { name: /^(A4 printout|Wydruk A4): Padrón/ }).first().click();

    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog).toBeVisible();

    // Verify Padrón tab is active by default (contains Ajuntament de València)
    await expect(dialog.getByText(/Ajuntament de València/i).first()).toBeVisible();

    // Switch to EX-18 tab
    const ex18Tab = dialog.getByRole("button", { name: /EX-18|NIE Verde/i }).first();
    await ex18Tab.click();

    // Verify EX-18 content (Policía Nacional reference)
    await expect(dialog.getByText(/Policía Nacional/i).first()).toBeVisible();

    // Switch to Tasa 790 tab
    const tasa790Tab = dialog.getByRole("button", { name: /Tasa 790|Código 012/i }).first();
    await tasa790Tab.click();

    // Verify Tasa 790 content: fee displayed and bank payment steps
    await expect(dialog.getByText(/790/).first()).toBeVisible();
    await expect(dialog.getByText(/€12/i).first()).toBeVisible();

    // Verify participating banks are listed
    await expect(dialog.getByText(/BBVA|CaixaBank|Santander/i).first()).toBeVisible();

    await closeModal(page);
  });

  test("should open SIP Healthcare modal, select neighborhood, and switch entitlement pathways", async ({ page }) => {
    // Open the SIP printout from its row
    await page.getByRole("button", { name: /^(A4 printout|Wydruk A4): Karta zdrowia SIP/ }).first().click();

    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog).toBeVisible();

    // Verify modal title
    await expect(dialog.getByText(/SIP Public Healthcare|Tarjeta SIP|Sanitat/i).first()).toBeVisible();

    // Verify pathway selection cards are visible
    await expect(dialog.getByText(/Autónomo.*RETA|Spanish Social Security/i).first()).toBeVisible();

    // Click S1 pathway to select it
    const s1Card = dialog.locator("div").filter({ hasText: /Form S1|Polish NFZ/i }).first();
    await s1Card.click();

    // Navigate to Health Center tab
    const healthCenterTab = dialog.getByRole("button", { name: /Health Center|Centro de Salud|Doctor/i }).first();
    await healthCenterTab.click();

    // Verify health center selector is visible with neighborhood options
    const centerSelect = dialog.locator("select").first();
    await expect(centerSelect).toBeVisible();

    // Verify Centro de Salud details card is visible
    await expect(dialog.getByText(/Centro de Salud/i).first()).toBeVisible();

    await closeModal(page);
  });

  test("should validate SEPA IBAN in modal with valid and invalid inputs", async ({ page }) => {
    // Open SEPA modal from Tools
    await openTools(page);
    const sepaBtn = page.getByRole("button", { name: /Bank and direct debits|Bank i polecenia zapłaty/i }).first();
    await sepaBtn.click();

    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog).toBeVisible();

    // The IBAN starts empty (no sample account is printed); type a valid one
    const ibanInput = dialog.locator("input.font-mono, input[type='text']").first();
    await expect(ibanInput).toHaveValue("");
    await ibanInput.fill("ES9121000418450200051332");
    const validBadge = dialog.getByText(/Valid.*IBAN|IBAN.*Verified|Válido/i).first();
    await expect(validBadge).toBeVisible();

    // Verify bank entity was detected (CaixaBank for ES9121000418450200051332)
    await expect(dialog.getByText(/CaixaBank/i).first()).toBeVisible();

    // Now input an invalid one
    await ibanInput.fill("ES0000000000000000000000");

    // Verify invalid IBAN error feedback
    const invalidBadge = dialog.getByText(/Invalid.*IBAN|IBAN.*Invalid|Inválido/i).first();
    await expect(invalidBadge).toBeVisible();

    // Restore valid IBAN
    await ibanInput.fill("ES9121000418450200051332");

    // Verify valid state is restored
    await expect(dialog.getByText(/Valid.*IBAN|IBAN.*Verified|Válido/i).first()).toBeVisible();

    await closeModal(page);
  });

  test("should open RIVIA modal on Pets with 30-day countdown and verify statutory fee breakdown", async ({ page }) => {
    await switchWorkspace(page, "pets");
    const riviaBtn = page.getByRole("button", { name: /RIVIA pet register|Rejestr zwierząt RIVIA/i }).first();
    await riviaBtn.click();

    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog).toBeVisible();

    // Verify modal title
    await expect(dialog.getByText(/RIVIA|Companion Animal|Pet Registration/i).first()).toBeVisible();

    // Verify 30-day countdown is displayed
    await expect(dialog.getByText(/Days left to register|Dni na rejestrację/i).first()).toBeVisible();

    // Verify countdown deadline date
    await expect(dialog.getByText(/Deadline: |Termin: /).first()).toBeVisible();

    // A cat pays only the vet registration (€25.00, shown as the fee and the total); the city dog register fee is gone.
    await expect(dialog.getByText(/€25\.00/)).toHaveCount(2);
    await expect(dialog.getByText(/€14\.43|€39\.43/)).toHaveCount(0);

    // Verify tab navigation exists (checklist, clinics tabs)
    const checklistTab = dialog.getByRole("button", { name: /Steps at the vet|Kroki u weterynarza/i }).first();
    await expect(checklistTab).toBeVisible();

    await closeModal(page);
  });
});

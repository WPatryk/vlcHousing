import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace, closeModal } from "./helpers/navigation";

test.describe("Valencia Landing & Statutory Bureaucracy Gating (E2E)", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "valencia-landing");
  });

  test("should display Padrón prerequisite lockout warning on EX-18 and unlock after completion", async ({ page }) => {
    // When Padrón is pending (default), the NIE Verde stream card shows a prerequisite warning badge
    const padronWarning = page.getByText(/Padrón Prerequisite Pending|Wymagane Zameldowanie/i).first();
    await expect(padronWarning).toBeVisible();

    // Now toggle Padrón stream to completed via select
    const padronCard = page.locator("div").filter({ has: page.locator("h4").filter({ hasText: /Empadronamiento|Padrón/i }) }).first();
    const padronSelect = padronCard.locator("select").first();
    await padronSelect.selectOption("completed");
    await page.waitForTimeout(300);

    // After Padrón is completed, the prerequisite warning on NIE Verde should disappear
    await expect(page.getByText(/Padrón Prerequisite Pending|Wymagane Zameldowanie/i)).not.toBeVisible({ timeout: 5000 });
  });

  test("should navigate Cita Previa modal tabs: Padrón, EX-18, and Tasa 790 Code 012", async ({ page }) => {
    // Open Cita Previa modal from workspace header button (text: "Cita Previa & Dossiers" or "Wizyty Urzędowe i Wnioski")
    const citaPreviaBtn = page.getByRole("button", { name: /Cita Previa|Wizyty Urzędowe/i }).first();
    await citaPreviaBtn.click();

    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog).toBeVisible();

    // Verify Padrón tab is active by default (contains Ajuntament de València)
    await expect(dialog.getByText(/Ajuntament de València/i).first()).toBeVisible();

    // Switch to EX-18 tab
    const ex18Tab = dialog.getByRole("button", { name: /EX-18|NIE Verde/i }).first();
    await ex18Tab.click();
    await page.waitForTimeout(200);

    // Verify EX-18 content (Policía Nacional reference)
    await expect(dialog.getByText(/Policía Nacional/i).first()).toBeVisible();

    // Switch to Tasa 790 tab
    const tasa790Tab = dialog.getByRole("button", { name: /Tasa 790|Código 012/i }).first();
    await tasa790Tab.click();
    await page.waitForTimeout(200);

    // Verify Tasa 790 content: fee displayed and bank payment steps
    await expect(dialog.getByText(/790/).first()).toBeVisible();
    await expect(dialog.getByText(/€12/i).first()).toBeVisible();

    // Verify participating banks are listed
    await expect(dialog.getByText(/BBVA|CaixaBank|Santander/i).first()).toBeVisible();

    await closeModal(page);
  });

  test("should open SIP Healthcare modal, select neighborhood, and switch entitlement pathways", async ({ page }) => {
    // Open SIP Healthcare modal (text: "SIP Health Card" or "Karta Zdrowia SIP")
    const sipBtn = page.getByRole("button", { name: /SIP Health|Karta Zdrowia SIP/i }).first();
    await sipBtn.click();

    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog).toBeVisible();

    // Verify modal title
    await expect(dialog.getByText(/SIP Public Healthcare|Tarjeta SIP|Sanitat/i).first()).toBeVisible();

    // Verify pathway selection cards are visible
    await expect(dialog.getByText(/Autónomo.*RETA|Spanish Social Security/i).first()).toBeVisible();

    // Click S1 pathway to select it
    const s1Card = dialog.locator("div").filter({ hasText: /Form S1|Polish NFZ/i }).first();
    await s1Card.click();
    await page.waitForTimeout(200);

    // Navigate to Health Center tab
    const healthCenterTab = dialog.getByRole("button", { name: /Health Center|Centro de Salud|Doctor/i }).first();
    await healthCenterTab.click();
    await page.waitForTimeout(200);

    // Verify health center selector is visible with neighborhood options
    const centerSelect = dialog.locator("select").first();
    await expect(centerSelect).toBeVisible();

    // Verify Centro de Salud details card is visible
    await expect(dialog.getByText(/Centro de Salud/i).first()).toBeVisible();

    await closeModal(page);
  });

  test("should validate SEPA IBAN in modal with valid and invalid inputs", async ({ page }) => {
    // Open SEPA modal (text: "SEPA & Direct Debits" or "Bankowość SEPA & Rachunki")
    const sepaBtn = page.getByRole("button", { name: /SEPA.*Direct|Bankowość SEPA/i }).first();
    await sepaBtn.click();

    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog).toBeVisible();

    // The default IBAN is pre-filled and valid — verify success state
    const validBadge = dialog.getByText(/Valid.*IBAN|IBAN.*Verified|Válido/i).first();
    await expect(validBadge).toBeVisible();

    // Verify bank entity was detected (CaixaBank for the default IBAN ES9121000418450200051332)
    await expect(dialog.getByText(/CaixaBank/i).first()).toBeVisible();

    // Now clear the IBAN and input an invalid one
    const ibanInput = dialog.locator("input.font-mono, input[type='text']").first();
    await ibanInput.fill("ES0000000000000000000000");
    await page.waitForTimeout(300);

    // Verify invalid IBAN error feedback
    const invalidBadge = dialog.getByText(/Invalid.*IBAN|IBAN.*Invalid|Inválido/i).first();
    await expect(invalidBadge).toBeVisible();

    // Restore valid IBAN
    await ibanInput.fill("ES9121000418450200051332");
    await page.waitForTimeout(300);

    // Verify valid state is restored
    await expect(dialog.getByText(/Valid.*IBAN|IBAN.*Verified|Válido/i).first()).toBeVisible();

    await closeModal(page);
  });

  test("should open RIVIA modal with 30-day countdown and verify statutory fee breakdown", async ({ page }) => {
    // Open RIVIA modal (text: "RIVIA Pet Register" or "Rejestr Kotów RIVIA")
    const riviaBtn = page.getByRole("button", { name: /RIVIA Pet|Rejestr Kotów RIVIA/i }).first();
    await riviaBtn.click();

    const dialog = page.locator("div[role='dialog']").first();
    await expect(dialog).toBeVisible();

    // Verify modal title
    await expect(dialog.getByText(/RIVIA|Companion Animal|Pet Registration/i).first()).toBeVisible();

    // Verify 30-day countdown is displayed (shows "X Días" countdown)
    await expect(dialog.getByText(/Días/i).first()).toBeVisible();

    // Verify countdown deadline date
    await expect(dialog.getByText(/Plazo|Deadline|Límite/i).first()).toBeVisible();

    // Verify statutory fee breakdown: €25.00 vet, €14.43 municipal, €39.43 total
    await expect(dialog.getByText(/€25\.00/)).toBeVisible();
    await expect(dialog.getByText(/€14\.43/)).toBeVisible();
    await expect(dialog.getByText(/€39\.43/)).toBeVisible();

    // Verify tab navigation exists (checklist, clinics tabs)
    const checklistTab = dialog.getByRole("button", { name: /Checklist|Lista/i }).first();
    await expect(checklistTab).toBeVisible();

    await closeModal(page);
  });
});

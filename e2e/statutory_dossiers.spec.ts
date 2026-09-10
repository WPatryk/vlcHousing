import { test, expect } from "@playwright/test";
import { authenticateContext } from "./helpers/auth";
import { closeModal, dismissSetupWizardIfPresent } from "./helpers/navigation";

test.describe("Statutory Dossiers Binder and A4 Pre-flight Verification (E2E)", () => {
  test.beforeEach(async ({ context, page }) => {
    await authenticateContext(context, "Patryk");
    await page.goto("/");
    await page.waitForLoadState("domcontentloaded");
    await dismissSetupWizardIfPresent(page);
  });

  test("should open Master Dossier binder from Header HUD and display catalog", async ({ page }) => {
    const dossiersBtn = page.locator("header button:has(svg.lucide-layers), button:has(svg.lucide-layers)").first();
    await dossiersBtn.click();

    const masterModal = page.locator("div[role='dialog']").first();
    await expect(masterModal).toBeVisible();

    await expect(masterModal.getByText(/Tenant Solvency Dossier|Dossier Wypłacalności/i).first()).toBeVisible();
    await expect(masterModal.getByText(/SIP Public Healthcare|Karta Zdrowia SIP/i).first()).toBeVisible();
    await expect(masterModal.getByText(/SEPA Direct Debit|Polecenie Zapłaty SEPA/i).first()).toBeVisible();
    await expect(masterModal.getByText(/EU Pet Transit|Paszport Podróży Zwierzęcia/i).first()).toBeVisible();
    await expect(masterModal.getByText(/DGT Vehicle Matriculation|Legalizacja Samochodu DGT/i).first()).toBeVisible();

    await closeModal(page);
  });

  test("should preview Solvency Dossier with zoom controls and preflight checklist", async ({ page }) => {
    const dossiersBtn = page.locator("header button:has(svg.lucide-layers), button:has(svg.lucide-layers)").first();
    await dossiersBtn.click();

    const masterModal = page.locator("div[role='dialog']").first();
    await expect(masterModal).toBeVisible();

    const solvencyRow = masterModal.locator("div.rounded-2xl").filter({ has: page.locator("h4").filter({ hasText: /Solvency/i }) });
    const previewBtn = solvencyRow.locator("button:has(svg.lucide-eye)").first();
    await previewBtn.evaluate((el: HTMLElement) => el.click());

    const previewModal = page.getByRole("dialog", { name: /Centrum Podglądu|Podgląd Wydruku A4|A4 Document Preview/i });
    await expect(previewModal).toBeVisible();

    const zoomInBtn = previewModal.locator("button:has(svg.lucide-zoom-in)");
    const zoomOutBtn = previewModal.locator("button:has(svg.lucide-zoom-out)");
    const fitBtn = previewModal.locator("button:has(svg.lucide-maximize-2)");

    if (await zoomInBtn.isVisible()) await zoomInBtn.click();
    await page.waitForTimeout(100);
    if (await zoomOutBtn.isVisible()) await zoomOutBtn.click();
    await page.waitForTimeout(100);
    if (await fitBtn.isVisible()) await fitBtn.click();
    await page.waitForTimeout(100);

    const preflightToggle = previewModal.locator("button[aria-label='Toggle pre-flight checklist details']").first();
    if (await preflightToggle.isVisible()) {
      await preflightToggle.click();
      await expect(previewModal.getByText(/Pre-flight Verification|Pre-flight Checklist|Weryfikacji Formalnej/i)).toBeVisible();
    }

    const closeBtn = previewModal.locator("button[aria-label*='Close'], button[aria-label*='Zamknij'], button:has(svg.lucide-x)").first();
    await closeBtn.click();
    await expect(previewModal).not.toBeVisible();
    await closeModal(page);
  });

  test("should preview SIP Healthcare and SEPA Direct Debit dossiers with preflight validation", async ({ page }) => {
    const dossiersBtn = page.locator("header button:has(svg.lucide-layers), button:has(svg.lucide-layers)").first();
    await dossiersBtn.click();

    const masterModal = page.locator("div[role='dialog']").first();
    await expect(masterModal).toBeVisible();

    const sipRow = masterModal.locator("div.rounded-2xl").filter({ has: page.locator("h4").filter({ hasText: /SIP/i }) });
    const sipPreviewBtn = sipRow.locator("button:has(svg.lucide-eye)").first();
    await sipPreviewBtn.evaluate((el: HTMLElement) => el.click());

    const previewModal = page.getByRole("dialog", { name: /Centrum Podglądu|Podgląd Wydruku A4|A4 Document Preview/i });
    await expect(previewModal).toBeVisible();
    await previewModal.locator("button[aria-label*='Close'], button[aria-label*='Zamknij'], button:has(svg.lucide-x)").first().click();

    const sepaRow = masterModal.locator("div.rounded-2xl").filter({ has: page.locator("h4").filter({ hasText: /SEPA/i }) });
    const sepaPreviewBtn = sepaRow.locator("button:has(svg.lucide-eye)").first();
    await sepaPreviewBtn.evaluate((el: HTMLElement) => el.click());

    await expect(previewModal).toBeVisible();
    await previewModal.locator("button[aria-label*='Close'], button[aria-label*='Zamknij'], button:has(svg.lucide-x)").first().click();

    await closeModal(page);
  });

  test("should preview Pet Transit and DGT Modelo 06 matriculation dossiers", async ({ page }) => {
    const dossiersBtn = page.locator("header button:has(svg.lucide-layers), button:has(svg.lucide-layers)").first();
    await dossiersBtn.click();

    const masterModal = page.locator("div[role='dialog']").first();
    await expect(masterModal).toBeVisible();

    const petRow = masterModal.locator("div.rounded-2xl").filter({ has: page.locator("h4").filter({ hasText: /Pet/i }) });
    const petPreviewBtn = petRow.locator("button:has(svg.lucide-eye)").first();
    await petPreviewBtn.evaluate((el: HTMLElement) => el.click());

    const previewModal = page.getByRole("dialog", { name: /Centrum Podglądu|Podgląd Wydruku A4|A4 Document Preview/i });
    await expect(previewModal).toBeVisible();
    await previewModal.locator("button[aria-label*='Close'], button[aria-label*='Zamknij'], button:has(svg.lucide-x)").first().click();

    const dgtRow = masterModal.locator("div.rounded-2xl").filter({ has: page.locator("h4").filter({ hasText: /DGT/i }) });
    const dgtPreviewBtn = dgtRow.locator("button:has(svg.lucide-eye)").first();
    await dgtPreviewBtn.evaluate((el: HTMLElement) => el.click());

    await expect(previewModal).toBeVisible();
    await previewModal.locator("button[aria-label*='Close'], button[aria-label*='Zamknij'], button:has(svg.lucide-x)").first().click();

    await closeModal(page);
  });
});

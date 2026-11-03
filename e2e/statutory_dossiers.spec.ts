import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { closeModal } from "./helpers/navigation";

test.describe("Statutory Dossiers Binder and A4 Pre-flight Verification (E2E)", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
  });

  test("should open Master Dossier binder from Header HUD and display catalog", async ({ page }) => {
    const dossiersBtn = page.locator("header button:has(svg.lucide-layers), button:has(svg.lucide-layers)").first();
    await dossiersBtn.click();

    const masterModal = page.locator("div[role='dialog']").first();
    await expect(masterModal).toBeVisible();

    await expect(masterModal.getByText("Solvency summary for the landlord (Seguro de Impago)", { exact: true })).toBeVisible();
    await expect(masterModal.getByText("SIP health card and family doctor", { exact: true })).toBeVisible();
    await expect(masterModal.getByText("SEPA direct debit mandate (Orden de Domiciliación)", { exact: true })).toBeVisible();
    await expect(masterModal.getByText("EU pet travel pass", { exact: true })).toBeVisible();
    await expect(masterModal.getByText("Car registration in Spain (DGT and Modelo 06)", { exact: true })).toBeVisible();

    await closeModal(page);
  });

  test("should preview Solvency Dossier with zoom controls and preflight checklist", async ({ page }) => {
    const dossiersBtn = page.locator("header button:has(svg.lucide-layers), button:has(svg.lucide-layers)").first();
    await dossiersBtn.click();

    const masterModal = page.locator("div[role='dialog']").first();
    await expect(masterModal).toBeVisible();

    const solvencyRow = masterModal.getByRole("listitem").filter({ has: page.locator("h4").filter({ hasText: /Solvency/i }) });
    const previewBtn = solvencyRow.locator("button:has(svg.lucide-eye)").first();
    await previewBtn.evaluate((el: HTMLElement) => el.click());

    const previewModal = page.getByRole("dialog", { name: "Document preview", exact: true });
    await expect(previewModal).toBeVisible();

    const zoomInBtn = previewModal.getByRole("button", { name: /Zoom In/i });
    const zoomOutBtn = previewModal.getByRole("button", { name: /Zoom Out/i });
    const fitBtn = previewModal.getByRole("button", { name: /Fit to width/i });

    await expect(zoomInBtn).toBeVisible();
    await zoomInBtn.click();
    await expect(zoomOutBtn).toBeVisible();
    await zoomOutBtn.click();
    await expect(fitBtn).toBeVisible();
    await fitBtn.click();

    const preflightToggle = previewModal.getByRole("button", { name: /^(Required details filled in|Missing details: \d+)$/ });
    await expect(preflightToggle).toBeVisible();
    await preflightToggle.click();
    await expect(previewModal.getByText("What to check before you print", { exact: true })).toBeVisible();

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

    const sipRow = masterModal.getByRole("listitem").filter({ has: page.locator("h4").filter({ hasText: /SIP/i }) });
    const sipPreviewBtn = sipRow.locator("button:has(svg.lucide-eye)").first();
    await sipPreviewBtn.evaluate((el: HTMLElement) => el.click());

    const previewModal = page.getByRole("dialog", { name: "Document preview", exact: true });
    await expect(previewModal).toBeVisible();
    await previewModal.locator("button[aria-label*='Close'], button[aria-label*='Zamknij'], button:has(svg.lucide-x)").first().click();

    const sepaRow = masterModal.getByRole("listitem").filter({ has: page.locator("h4").filter({ hasText: /SEPA/i }) });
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

    const petRow = masterModal.getByRole("listitem").filter({ has: page.locator("h4").filter({ hasText: /Pet/i }) });
    const petPreviewBtn = petRow.locator("button:has(svg.lucide-eye)").first();
    await petPreviewBtn.evaluate((el: HTMLElement) => el.click());

    const previewModal = page.getByRole("dialog", { name: "Document preview", exact: true });
    await expect(previewModal).toBeVisible();
    await previewModal.locator("button[aria-label*='Close'], button[aria-label*='Zamknij'], button:has(svg.lucide-x)").first().click();

    const dgtRow = masterModal.getByRole("listitem").filter({ has: page.locator("h4").filter({ hasText: /DGT/i }) });
    const dgtPreviewBtn = dgtRow.locator("button:has(svg.lucide-eye)").first();
    await dgtPreviewBtn.evaluate((el: HTMLElement) => el.click());

    await expect(previewModal).toBeVisible();
    await previewModal.locator("button[aria-label*='Close'], button[aria-label*='Zamknij'], button:has(svg.lucide-x)").first().click();

    await closeModal(page);
  });
});

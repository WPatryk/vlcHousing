import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace } from "./helpers/navigation";

// The master dossier binder was removed (docs/casita/ROADMAP.md, step 0); A4 printouts stay reachable from Papers.
test.describe("Statutory A4 dossiers from Papers (E2E)", () => {
  test.beforeEach(async ({ page }) => {
    await loginViaKeypad(page, "Patryk");
    await switchWorkspace(page, "valencia-landing");
  });

  test("previews the SIP application with zoom controls and the pre-flight checklist", async ({ page }) => {
    await page.getByRole("button", { name: /SIP health card|Karta zdrowia SIP/i }).first().click();
    const sipModal = page.getByRole("dialog").first();
    await sipModal.getByRole("button", { name: /3\. SIP application \(A4\)|3\. Wniosek o kartę SIP \(A4\)/i }).click();
    await sipModal.getByRole("button", { name: /Preview A4|Podgląd A4/i }).first().click();

    const previewModal = page.getByRole("dialog").last();
    await expect(previewModal.getByRole("button", { name: /Zoom in|Powiększ/i })).toBeVisible();
    await previewModal.getByRole("button", { name: /Zoom in|Powiększ/i }).click();
    await previewModal.getByRole("button", { name: /Zoom out|Pomniejsz/i }).click();

    const preflightToggle = previewModal.locator("button[aria-label='Toggle pre-flight checklist details']").first();
    await expect(preflightToggle).toBeVisible();
    await preflightToggle.click();
    await expect(preflightToggle).toHaveAttribute("aria-expanded", "true");
  });
});

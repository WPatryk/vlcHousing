import { Page } from "@playwright/test";

export type WorkspaceTab =
  | "mission-control"
  | "housing"
  | "cargo"
  | "warsaw-handover"
  | "timeline"
  | "pet-transit"
  | "road-trip"
  | "runway"
  | "valencia-landing";

const WORKSPACE_PATTERNS: Record<WorkspaceTab, RegExp> = {
  "mission-control": /Pulpit Główny|Overview|Centrum Dowodzenia|Mission Control/i,
  "housing": /Mieszkania Walencja|Housing Hunter|Mieszkanie|Housing/i,
  "cargo": /Logistyka i Bagaż|Cargo Logistics|Ładunek|Cargo/i,
  "warsaw-handover": /Zdanie Mieszkania WAW|Warsaw Handover|Przekazanie WAW/i,
  "timeline": /Oś Czasu i Zadania|Timeline & Tasks|Oś Czasu|Timeline/i,
  "pet-transit": /Koty: Dokumenty i Podróż|Pet Documents & Travel|Pupil|Pet Transit/i,
  "road-trip": /Trasa Samochodowa A|Route A Transit|Trasa Autem|Road Trip/i,
  "runway": /Budżet i Wydatki|Budget & Runway|Budżet Runway|Runway/i,
  "valencia-landing": /Lądowanie w Walencji|Valencia Landing|Lądowanie VLC/i,
};

const WORKSPACE_SHORTCUTS: Record<WorkspaceTab, string> = {
  "mission-control": "1",
  "housing": "2",
  "cargo": "3",
  "warsaw-handover": "4",
  "timeline": "5",
  "pet-transit": "6",
  "road-trip": "7",
  "runway": "8",
  "valencia-landing": "9",
};

export async function dismissOnboardingIfPresent(page: Page): Promise<void> {
  try {
    const wizardModal = page.locator("div[role='dialog']").filter({ hasText: /Kreator Konfiguracji|Setup Wizard|Witaj w Panelu/i }).first();
    if (await wizardModal.isVisible({ timeout: 1000 })) {
      await page.keyboard.press("Escape");
      await page.waitForTimeout(200);
    }
  } catch {}
}

export const dismissSetupWizardIfPresent = dismissOnboardingIfPresent;

export async function switchWorkspace(page: Page, tab: WorkspaceTab): Promise<void> {
  await dismissOnboardingIfPresent(page);
  const pattern = WORKSPACE_PATTERNS[tab];
  if (pattern) {
    const tabBtn = page.locator("button[role='tab']").filter({ hasText: pattern }).first();
    if (await tabBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
      await tabBtn.click();
      await page.waitForTimeout(150);
      return;
    }
  }
  const shortcut = WORKSPACE_SHORTCUTS[tab];
  if (shortcut) {
    await page.keyboard.press(shortcut);
    await page.waitForTimeout(150);
  }
}

export async function closeModal(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
  await page.waitForTimeout(150);
}

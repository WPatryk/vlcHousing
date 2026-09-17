import { expect, Page } from "@playwright/test";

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
  "housing": /Mieszkania Walencja|Housing Hunter|Housing Hunt|Mieszkanie|Housing/i,
  "cargo": /Logistyka i Bagaż|Cargo Logistics|Ładunek|Cargo/i,
  "warsaw-handover": /Zdanie Mieszkania WAW|Warsaw Handover|Przekazanie WAW/i,
  "timeline": /Oś Czasu i Zadania|Timeline & Tasks|Oś Czasu|Timeline/i,
  "pet-transit": /Koty: Dokumenty i Podróż|Pet Documents & Travel|Pupil|Pet Transit/i,
  "road-trip": /Trasa Samochodowa A|Route A Transit|Trasa Autem|Road Trip/i,
  "runway": /Budżet i Wydatki|Budget & Runway|Finances & Budget|Finanse i Budżet|Budżet Runway|Runway/i,
  "valencia-landing": /Lądowanie w Walencji|Valencia Landing|Lądowanie VLC/i,
};

export async function switchWorkspace(page: Page, tab: WorkspaceTab): Promise<void> {
  const pattern = WORKSPACE_PATTERNS[tab];
  const tabBtn = page.locator("button[role='tab']").filter({ hasText: pattern }).first();
  await expect(tabBtn).toBeVisible();
  await tabBtn.click();
  await expect(tabBtn).toHaveAttribute("aria-selected", "true");
}

export async function closeModal(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
}

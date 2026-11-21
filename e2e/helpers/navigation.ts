import { expect, Page } from "@playwright/test";

export type WorkspaceTab =
  | "timeline"
  | "pet-transit"
  | "runway"
  | "valencia-landing";

const WORKSPACE_PATTERNS: Record<WorkspaceTab, RegExp> = {
  "timeline": /Dates and tasks|Terminy i zadania/i,
  "pet-transit": /Pet travel|Podróż zwierząt/i,
  "runway": /Money and budget|Finanse i budżet/i,
  "valencia-landing": /Life in Valencia|Życie w Walencji/i,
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

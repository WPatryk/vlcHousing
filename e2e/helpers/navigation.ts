import { expect, Page } from "@playwright/test";

export type WorkspaceTab = "money" | "papers" | "pets";

const SECTION_NAMES: Record<WorkspaceTab, RegExp> = {
  money: /^(Money|Pieniądze)$/,
  papers: /^(Documents|Dokumenty)$/,
  pets: /^(Pets|Zwierzęta)$/,
};

export async function switchWorkspace(page: Page, tab: WorkspaceTab): Promise<void> {
  const name = SECTION_NAMES[tab];
  const sideMenu = page.getByRole("navigation", { name: /^(Sections|Sekcje)$/ });
  const phoneTabs = page.getByRole("navigation", { name: /^(Main menu|Menu główne)$/ });
  await expect(sideMenu.or(phoneTabs).filter({ visible: true })).toBeVisible();
  const isPhone = !(await sideMenu.isVisible());
  if (isPhone && tab !== "money") {
    await page.getByRole("button", { name: /^(More|Więcej): / }).click();
    await page.getByRole("dialog").getByRole("button", { name }).click();
  } else {
    const item = (isPhone ? phoneTabs : sideMenu).getByRole("button", { name });
    await item.click();
    await expect(item).toHaveAttribute("aria-current", "page");
  }
  await expect(page).toHaveURL(new RegExp(`[?&]tab=${tab}$`));
}

export async function closeModal(page: Page): Promise<void> {
  await page.keyboard.press("Escape");
}

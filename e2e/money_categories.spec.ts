import fs from "node:fs";
import path from "node:path";
import { test, expect, type Page } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

test.use({ serviceWorkers: "block" });
const EVIDENCE = path.resolve("test-results/language-evidence/money_categories");
const MIN_TOUCH_PX = 44;

const COPY = {
  pl: {
    language: "Polski", add: "Dodaj", expense: "Wydatek", addTitle: "Dodaj wydatek", editTitle: "Edytuj wydatek", amount: "Kwota",
    group: "Główna", subcategory: "Podkategoria", note: "Notatka", save: "Zapisz wydatek", saveChanges: "Zapisz zmiany", saved: "Zapisano zmiany.", hide: "Ukryj", show: "Pokaż",
    other: /^Inne w tym miesiącu: \d+$/, manage: "Ustawienia › Kategorie", categoriesTab: "Kategorie",
    newSubcategory: "Nowa podkategoria w grupie Rozrywka", addSubcategory: "Dodaj podkategorię", categorySaved: "Zapisano kategorię.",
    settle: "Rozliczenie", settleNote: "Stare rozliczenie przeprowadzki.", notifications: "Powiadomienia",
  },
  en: {
    language: "English", add: "Add", expense: "Expense", addTitle: "Add an expense", editTitle: "Edit expense", amount: "Amount",
    group: "Group", subcategory: "Subcategory", note: "Note", save: "Save expense", saveChanges: "Save changes", saved: "Changes saved.", hide: "Hide", show: "Show",
    other: /^Other this month: \d+$/, manage: "Settings › Categories", categoriesTab: "Categories",
    newSubcategory: "New subcategory in Rozrywka", addSubcategory: "Add subcategory", categorySaved: "Category saved.",
    settle: "Settling up", settleNote: "The old move settlement.", notifications: "Notifications",
  },
};

async function checkLayout(page: Page, name: string) {
  const sizes = await page.locator("main").locator("a, button, input, select, summary").evaluateAll((elements) =>
    elements.filter((element) => element.getBoundingClientRect().height > 0)
      .map((element) => ({ label: element.getAttribute("aria-label") ?? element.textContent, height: element.getBoundingClientRect().height })));
  for (const size of sizes) expect.soft(size.height, `${name}: ${size.label}`).toBeGreaterThanOrEqual(MIN_TOUCH_PX);
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), name).toBe(false);
  await page.screenshot({ path: path.join(EVIDENCE, `${name}.png`), fullPage: true, animations: "disabled" });
}

test.describe("Other review and categories on Pieniądze", () => {
  for (const language of ["pl", "en"] as const) {
    for (const width of [390, 1440]) {
      test(`move an Other expense into a new subcategory in ${language} at ${width}px`, async ({ page }) => {
        const copy = COPY[language];
        const note = `Inne ${language} ${width}`;
        const newName = `Kino plenerowe ${language} ${width}`;
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        fs.mkdirSync(EVIDENCE, { recursive: true });
        await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
        await page.goto("/login");
        await page.getByRole("button", { name: copy.language, exact: true }).click();
        await loginViaKeypad(page);
        await page.goto("/?tab=money");
        const toasts = page.getByRole("region", { name: copy.notifications });

        await page.getByRole("button", { name: copy.add, exact: true }).click();
        await page.getByRole("button", { name: copy.expense, exact: true }).click();
        const addSheet = page.getByRole("dialog", { name: copy.addTitle });
        await addSheet.getByRole("textbox", { name: copy.amount }).fill("8");
        await addSheet.getByRole("combobox", { name: copy.group }).selectOption("Inne");
        await addSheet.getByRole("textbox", { name: copy.note }).fill(note);
        await addSheet.getByRole("button", { name: copy.save, exact: true }).click();
        await expect(addSheet).toBeHidden();

        const review = page.locator("details", { has: page.getByText(copy.other) });
        await review.getByText(copy.other).click();
        await expect(review.getByRole("button", { name: new RegExp(note) })).toBeVisible();
        await checkLayout(page, `${language}-${width}-other`);
        await review.getByRole("button", { name: copy.manage }).click();

        await expect(page.getByRole("button", { name: copy.categoriesTab })).toHaveAttribute("aria-pressed", "true");
        const fun = page.locator("details", { has: page.getByText("Rozrywka", { exact: true }) });
        await fun.getByText("Rozrywka", { exact: true }).click();
        await fun.getByRole("textbox", { name: copy.newSubcategory }).fill(newName);
        await fun.getByRole("button", { name: copy.addSubcategory }).click();
        await expect(toasts).toContainText(copy.categorySaved);
        await expect(fun.getByRole("listitem").last()).toContainText(newName);
        await checkLayout(page, `${language}-${width}-categories`);

        await page.goto("/?tab=money");
        await review.getByText(copy.other).click();
        await review.getByRole("button", { name: new RegExp(note) }).click();
        const editSheet = page.getByRole("dialog", { name: copy.editTitle });
        await editSheet.getByRole("combobox", { name: copy.group }).selectOption("Rozrywka");
        await editSheet.getByRole("combobox", { name: copy.subcategory }).selectOption(newName);
        await editSheet.getByRole("button", { name: copy.saveChanges, exact: true }).click();
        await expect(toasts).toContainText(copy.saved);
        await expect(review.getByRole("button", { name: new RegExp(note) })).toHaveCount(0);
        await expect(page.getByRole("button", { name: new RegExp(note) })).toContainText(newName);
        // Hidden subcategories leave the quick chips, so later specs still find "Kawa i herbata" there.
        await page.goto("/?tab=settings");
        await page.getByRole("button", { name: copy.categoriesTab }).click();
        await fun.getByText("Rozrywka", { exact: true }).click();
        await fun.getByRole("button", { name: `${copy.hide}: ${newName}` }).click();
        await expect(fun.getByRole("button", { name: `${copy.show}: ${newName}` })).toBeVisible();
        await page.goto("/?tab=money");

        await page.getByRole("button", { name: copy.settle, exact: true }).click();
        await page.reload();
        await expect(page.getByText(copy.settleNote)).toBeVisible();
        expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
        await page.screenshot({ path: path.join(EVIDENCE, `${language}-${width}-settle.png`), fullPage: true, animations: "disabled" });
        expect(errors).toEqual([]);
      });
    }
  }
});

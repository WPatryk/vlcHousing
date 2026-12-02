import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

test.use({ serviceWorkers: "block" });
const MIN_TOUCH_PX = 44;

const COPY = {
  pl: {
    language: "Polski", partner: "Marlena" as const, add: "Dodaj", expense: "Wydatek", addTitle: "Dodaj wydatek", editTitle: "Edytuj wydatek",
    amount: "Kwota", group: "Główna", paidBy: "Patryk", save: "Zapisz wydatek", saveChanges: "Zapisz zmiany", delete: "Usuń wydatek",
    added: "Dodano wydatek.", saved: "Zapisano zmiany.", deleted: "Usunięto wydatek.", restored: "Przywrócono wydatek.",
    typedAmount: "12,50", shownAmount: "21,00 €", notifications: "Powiadomienia", deletedList: "Usunięte w tym miesiącu: 1", restore: "Przywróć",
    history: ["Marlena, 01.11 10:00: dodała wydatek", "Marlena, 01.11 10:00: kwota 12,50 € → 21,00 €; kategoria Kawa i herbata → Inne"],
  },
  en: {
    language: "English", partner: "Patryk" as const, add: "Add", expense: "Expense", addTitle: "Add an expense", editTitle: "Edit expense",
    amount: "Amount", group: "Group", paidBy: "Marlena", save: "Save expense", saveChanges: "Save changes", delete: "Delete expense",
    added: "Expense added.", saved: "Changes saved.", deleted: "Expense deleted.", restored: "Expense restored.",
    typedAmount: "12.50", shownAmount: "€21.00", notifications: "Notifications", deletedList: "Deleted this month: 1", restore: "Restore",
    history: ["Patryk, 01/11 10:00: added the expense", "Patryk, 01/11 10:00: amount €12.50 → €21.00; category Kawa i herbata → Inne"],
  },
};

test.describe("expenses on Pieniądze", () => {
  for (const language of ["pl", "en"] as const) {
    for (const width of [390, 1440]) {
      test(`add, edit, delete and restore an expense in ${language} at ${width}px`, async ({ page }) => {
        const copy = COPY[language];
        const note = `Kawa ${language} ${width}`;
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
        await page.goto("/login");
        await page.getByRole("button", { name: copy.language, exact: true }).click();
        await loginViaKeypad(page, copy.partner);
        await page.goto("/?tab=money");
        const toasts = page.getByRole("region", { name: copy.notifications });

        await page.getByRole("button", { name: copy.add, exact: true }).click();
        await page.getByRole("button", { name: copy.expense, exact: true }).click();
        const addSheet = page.getByRole("dialog", { name: copy.addTitle });
        const sizes = await addSheet.locator("button, select, textarea, input:not([type=radio])").evaluateAll((elements) =>
          elements.map((element) => ({ label: element.getAttribute("aria-label") ?? element.textContent, height: element.getBoundingClientRect().height })));
        for (const size of sizes) expect(size.height, size.label ?? "").toBeGreaterThanOrEqual(MIN_TOUCH_PX);
        await addSheet.getByRole("textbox", { name: copy.amount }).fill(copy.typedAmount);
        await addSheet.getByRole("button", { name: "Kawa i herbata", exact: true }).click();
        await addSheet.getByRole("textbox", { name: language === "pl" ? "Notatka" : "Note" }).fill(note);
        await addSheet.getByRole("radio", { name: copy.paidBy }).check();
        await addSheet.getByRole("button", { name: copy.save, exact: true }).click();
        await expect(toasts).toContainText(copy.added);
        const row = page.getByRole("button", { name: new RegExp(note) });
        await expect(row).toContainText(copy.paidBy);

        await row.click();
        const editSheet = page.getByRole("dialog", { name: copy.editTitle });
        await expect(editSheet.getByRole("textbox", { name: copy.amount })).toHaveValue(copy.typedAmount);
        await editSheet.getByRole("textbox", { name: copy.amount }).fill("21");
        await editSheet.getByRole("combobox", { name: copy.group }).selectOption("Inne");
        await editSheet.getByRole("button", { name: copy.saveChanges, exact: true }).click();
        await expect(toasts).toContainText(copy.saved);
        await expect(row).toContainText(copy.shownAmount);

        await row.click();
        await expect(editSheet.getByRole("listitem")).toHaveText(copy.history);
        page.once("dialog", (dialog) => dialog.accept());
        await editSheet.getByRole("button", { name: copy.delete, exact: true }).click();
        await expect(toasts).toContainText(copy.deleted);
        await expect(row).toBeHidden();

        await page.getByText(copy.deletedList).click();
        await page.getByRole("button", { name: `${copy.restore}: ${note}`, exact: true }).click();
        await expect(toasts).toContainText(copy.restored);
        await expect(row).toBeVisible();

        expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
        expect(errors).toEqual([]);
      });
    }
  }

  test("a click beside the sheet or Esc closes it, asking first when something was typed", async ({ page }) => {
    const copy = COPY.pl;
    await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
    await page.goto("/login");
    await page.getByRole("button", { name: copy.language, exact: true }).click();
    await loginViaKeypad(page, copy.partner);
    await page.goto("/?tab=money");
    const openSheet = async () => {
      await page.getByRole("button", { name: copy.add, exact: true }).click();
      await page.getByRole("button", { name: copy.expense, exact: true }).click();
      return page.getByRole("dialog", { name: copy.addTitle });
    };
    const clickBeside = () => page.mouse.click(100, 450);

    const untouched = await openSheet();
    await clickBeside();
    await expect(untouched).toBeHidden();

    const typed = await openSheet();
    await typed.getByRole("textbox", { name: copy.amount }).fill(copy.typedAmount);
    const questions: string[] = [];
    page.on("dialog", (dialog) => { questions.push(dialog.message()); void (questions.length < 3 ? dialog.dismiss() : dialog.accept()); });
    await clickBeside();
    await page.keyboard.press("Escape");
    await expect(typed.getByRole("textbox", { name: copy.amount })).toHaveValue(copy.typedAmount);
    await page.keyboard.press("Escape");
    await expect(typed).toBeHidden();
    expect(questions).toEqual(["Odrzucić zmiany?", "Odrzucić zmiany?", "Odrzucić zmiany?"]);
  });
});

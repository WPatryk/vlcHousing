import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { switchWorkspace } from "./helpers/navigation";

test.use({ serviceWorkers: "block" });
const EVIDENCE = path.resolve("test-results/language-evidence/money_budget");
const MIN_TOUCH_PX = 44;

const COPY = {
  pl: {
    language: "Polski", left: "Zostało w budżecie", perDay: "Możesz jeszcze wydać dziennie", next: "Następny miesiąc", month: "grudzień 2026",
    editPlan: "Edytuj plan", savePlan: "Zapisz plan", planSaved: "Zapisano plan.", add: "Dodaj", expense: "Wydatek", addTitle: "Dodaj wydatek",
    editTitle: "Edytuj wydatek", amount: "Kwota", date: "Data", save: "Zapisz wydatek", delete: "Usuń wydatek", deleted: "Usunięto wydatek.",
    planned: ["300,00 €", "9,67 €"], afterExpense: ["254,50 €", "8,20 €"], typedAmount: "45,50", notifications: "Powiadomienia",
  },
  en: {
    language: "English", left: "Left in the budget", perDay: "You can still spend per day", next: "Next month", month: "December 2026",
    editPlan: "Edit plan", savePlan: "Save plan", planSaved: "Plan saved.", add: "Add", expense: "Expense", addTitle: "Add an expense",
    editTitle: "Edit expense", amount: "Amount", date: "Date", save: "Save expense", delete: "Delete expense", deleted: "Expense deleted.",
    planned: ["€300.00", "€9.67"], afterExpense: ["€254.50", "€8.20"], typedAmount: "45.50", notifications: "Notifications",
  },
};

test.describe("month budget on Pieniądze", () => {
  for (const language of ["pl", "en"] as const) {
    for (const width of [390, 1440]) {
      test(`plan, spend and delete in next month's budget in ${language} at ${width}px`, async ({ page }) => {
        const copy = COPY[language];
        const note = `Budżet ${language} ${width}`;
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
        await page.goto("/login");
        await page.getByRole("button", { name: copy.language, exact: true }).click();
        await loginViaKeypad(page);
        await page.goto("/?tab=money");
        const toasts = page.getByRole("region", { name: copy.notifications });
        const summary = page.getByRole("region", { name: copy.left });
        const expectSummary = async ([left, perDay]: string[]) => {
          await expect(summary.locator(".figure")).toHaveText(left);
          await expect(summary.getByText(copy.perDay).locator("..")).toContainText(perDay);
        };

        await page.getByRole("link", { name: copy.next }).click();
        await expect(page.getByRole("navigation", { name: language === "pl" ? "Miesiąc" : "Month" })).toContainText(copy.month);
        await page.getByRole("button", { name: copy.editPlan }).click();
        const planInputs = page.getByRole("textbox", { name: /^Plan: / });
        for (const input of await planInputs.all()) await input.fill("0");
        await page.getByRole("textbox", { name: "Plan: Kawa i herbata" }).fill("300");
        await page.getByRole("button", { name: copy.savePlan }).click();
        await expect(toasts).toContainText(copy.planSaved);
        // Read once, no retry: the new plan must already show when the toast does, not a moment later.
        expect((await summary.locator(".figure").textContent())?.replace(/\s/g, " ")).toBe(copy.planned[0].replace(/\s/g, " "));
        await expectSummary(copy.planned);

        await page.getByRole("button", { name: copy.add, exact: true }).click();
        await page.getByRole("button", { name: copy.expense, exact: true }).click();
        const addSheet = page.getByRole("dialog", { name: copy.addTitle });
        await addSheet.getByRole("textbox", { name: copy.amount }).fill(copy.typedAmount);
        await addSheet.getByRole("button", { name: "Kawa i herbata", exact: true }).click();
        await addSheet.getByLabel(copy.date).fill("2026-12-05");
        await addSheet.getByRole("textbox", { name: language === "pl" ? "Notatka" : "Note" }).fill(note);
        await addSheet.getByRole("button", { name: copy.save, exact: true }).click();
        await expectSummary(copy.afterExpense);

        const sizes = await page.locator("main").locator("a, button").evaluateAll((elements) =>
          elements.filter((element) => element.getBoundingClientRect().height > 0)
            .map((element) => ({ label: element.getAttribute("aria-label") ?? element.textContent, height: element.getBoundingClientRect().height })));
        for (const size of sizes) expect(size.height, size.label ?? "").toBeGreaterThanOrEqual(MIN_TOUCH_PX);
        expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
        fs.mkdirSync(EVIDENCE, { recursive: true });
        await page.screenshot({ path: path.join(EVIDENCE, `${language}-${width}.png`), fullPage: true, animations: "disabled" });

        await page.getByRole("button", { name: new RegExp(note) }).click();
        page.once("dialog", (dialog) => dialog.accept());
        await page.getByRole("dialog", { name: copy.editTitle }).getByRole("button", { name: copy.delete, exact: true }).click();
        await expect(toasts).toContainText(copy.deleted);
        await expectSummary(copy.planned);
        expect(errors).toEqual([]);
      });
    }
  }

  test.describe(() => {
    test.use({ serviceWorkers: "allow" });
    for (const width of [390, 1440]) test(`saved plan shows at once in the current month opened from the menu at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: "English", exact: true }).click();
      await loginViaKeypad(page);
      await page.goto("/");
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.reload();
      expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
      await switchWorkspace(page, "money");
      await page.getByRole("button", { name: "Edit plan" }).click();
      for (const input of await page.getByRole("textbox", { name: /^Plan: / }).all()) await input.fill("0");
      await page.getByRole("textbox", { name: "Plan: Kawa i herbata" }).fill("123");
      await page.getByRole("button", { name: "Save plan" }).click();
      await expect(page.getByRole("region", { name: "Notifications" })).toContainText("Plan saved.");
      expect(await page.locator(".budget-summary .summary-list dd").first().textContent()).toBe("€123.00");
      await expect(page.locator(".budget-summary .summary-list dd").first()).toHaveText("€123.00");
    });
  });
});

import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

test.use({ serviceWorkers: "block" });
const EVIDENCE = path.resolve("test-results/language-evidence/money_settle");
const MIN_TOUCH_PX = 44;

const COPY = {
  pl: {
    language: "Polski", add: "Dodaj", expense: "Wydatek", addTitle: "Dodaj wydatek", amount: "Kwota", note: "Notatka", save: "Zapisz wydatek",
    added: "Dodano wydatek.", notifications: "Powiadomienia", view: "Rozliczenie", balance: "Saldo", entries: "Wpisy w tym miesiącu",
    hero: /^Marlena oddaje Patrykowi [\d\s]+,\d{2}\s€ ≈ [\d\s]+,\d{2}\szł$/, nbpRate: "kurs NBP 4,3 z 01.11",
    opening: ["Saldo początkowe", "14.11", "Marlena +9 000,00 zł"], paidBy: "zapłacił Patryk · 40,00 €", effect: /^(Marlena \+\d+,\d{2}\s€|czeka na podział)$/,
    split: /^(Patryk \d+ % · Marlena \d+ % · (zamknięty|na żywo)|czeka na podział\. .+)$/, next: "Następny miesiąc", december: "grudzień 2026",
  },
  en: {
    language: "English", add: "Add", expense: "Expense", addTitle: "Add an expense", amount: "Amount", note: "Note", save: "Save expense",
    added: "Expense added.", notifications: "Notifications", view: "Settling up", balance: "Balance", entries: "Entries this month",
    hero: /^Marlena owes Patryk €[\d,]+\.\d{2} ≈ PLN\s[\d,]+\.\d{2}$/, nbpRate: "NBP rate 4.3 of 01/11",
    opening: ["Opening balance", "14/11", "Marlena +PLN 9,000.00"], paidBy: "paid by Patryk · €40.00", effect: /^(Marlena \+€\d+\.\d{2}|waiting for the split)$/,
    split: /^(Patryk \d+ % · Marlena \d+ % · (closed|live)|waiting for the split\. .+)$/, next: "Next month", december: "December 2026",
  },
};
const RUNS = [["pl", 390], ["pl", 1440], ["en", 390], ["en", 1440]] as const;

test.describe("settling up on Pieniądze", () => {
  for (const [language, width] of RUNS) {
    test(`see the balance, the opening balance and a personal expense's effect in ${language} at ${width}px`, async ({ page }) => {
      const copy = COPY[language];
      const note = `Rozliczenie ${language} ${width}`;
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: copy.language, exact: true }).click();
      await loginViaKeypad(page, "Patryk");
      await page.goto("/?tab=money");

      await page.getByRole("button", { name: copy.add, exact: true }).click();
      await page.getByRole("button", { name: copy.expense, exact: true }).click();
      const addSheet = page.getByRole("dialog", { name: copy.addTitle });
      await addSheet.getByRole("textbox", { name: copy.amount }).fill("40");
      await addSheet.getByRole("button", { name: "Kawa i herbata", exact: true }).click();
      await addSheet.getByRole("textbox", { name: copy.note }).fill(note);
      await addSheet.getByRole("radio", { name: "Patryk" }).check();
      await addSheet.getByRole("button", { name: copy.save, exact: true }).click();
      await expect(page.getByRole("region", { name: copy.notifications })).toContainText(copy.added);

      await page.getByRole("button", { name: copy.view, exact: true }).click();
      await page.reload();
      const hero = page.getByRole("region", { name: copy.balance });
      await expect(hero.locator(".settle-total")).toHaveText(copy.hero);
      await expect(hero.getByText(copy.nbpRate)).toBeVisible();

      const entries = page.getByRole("region", { name: copy.entries });
      await expect(entries.locator("p.meter-note").first()).toHaveText(copy.split);
      const [openingName, openingDate, openingEffect] = copy.opening;
      const opening = entries.getByRole("listitem").first();
      await expect(opening.locator(".settle-entry-name")).toHaveText(openingName);
      await expect(opening.locator(".meter-note")).toHaveText(openingDate);
      await expect(opening.locator(".settle-effect")).toHaveText(openingEffect);
      const added = entries.getByRole("listitem").filter({ hasText: note });
      await expect(added.locator(".meter-note")).toContainText(copy.paidBy);
      await expect(added.locator(".settle-effect")).toHaveText(copy.effect);

      const [heroBox, entriesBox] = [await hero.boundingBox(), await entries.boundingBox()];
      if (width === 1440) expect(heroBox!.x + heroBox!.width).toBeLessThanOrEqual(entriesBox!.x);
      else expect(heroBox!.y + heroBox!.height).toBeLessThanOrEqual(entriesBox!.y);
      const sizes = await page.locator("main").locator("a, button").evaluateAll((elements) =>
        elements.filter((element) => element.getBoundingClientRect().height > 0)
          .map((element) => ({ label: element.getAttribute("aria-label") ?? element.textContent, height: element.getBoundingClientRect().height })));
      for (const size of sizes) expect(size.height, size.label ?? "").toBeGreaterThanOrEqual(MIN_TOUCH_PX);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      await page.screenshot({ path: path.join(EVIDENCE, `${language}-${width}.png`), fullPage: true, animations: "disabled" });

      const shown = page.url();
      await page.getByRole("link", { name: copy.next }).click();
      await expect(page).not.toHaveURL(shown);
      await expect(page.getByRole("navigation", { name: language === "pl" ? "Miesiąc" : "Month" })).toContainText(new RegExp(copy.december, "i"));
      await expect(entries.getByText(openingName)).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});

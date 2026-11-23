import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

test.use({ serviceWorkers: "block" });
const EVIDENCE = path.resolve("test-results/language-evidence/money_income");
const MIN_TOUCH_PX = 44;

const COPY = {
  pl: {
    language: "Polski", view: "Dochody i wpłaty", previous: "Poprzedni miesiąc", gross: /^Przychód brutto/, rate: "Kurs EUR/PLN", social: "Zapłacony ZUS społeczny (PLN)",
    save: "Zapisz dochód", saved: "Zapisano dochód.", setup: "Ustawienia dochodów", notifications: "Powiadomienia",
    rateValue: "4,2537", patrykNet: ["16 240,16 zł", "12 496,46 zł"], marlenaNet: "6 370,00 zł", setupRow: "Od 2026-01: Ryczałt 12 % · EUR",
  },
  en: {
    language: "English", view: "Income and contributions", previous: "Previous month", gross: /^Gross income/, rate: "EUR/PLN rate", social: "Social ZUS paid (PLN)",
    save: "Save income", saved: "Income saved.", setup: "Income setup", notifications: "Notifications",
    rateValue: "4.2537", patrykNet: ["PLN 16,240.16", "PLN 12,496.46"], marlenaNet: "PLN 6,370.00", setupRow: "From 2026-01: Lump-sum tax (ryczałt) 12 % · EUR",
  },
};
const RUNS = [["pl", 390], ["pl", 1440], ["en", 390], ["en", 1440]] as const;

test.describe("monthly income on Pieniądze", () => {
  RUNS.forEach(([language, width], index) => {
    test(`type and edit both partners' income for a past month in ${language} at ${width}px`, async ({ page }) => {
      const copy = COPY[language];
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: copy.language, exact: true }).click();
      await loginViaKeypad(page);
      await page.goto("/?tab=money");
      await page.getByRole("button", { name: copy.view, exact: true }).click();
      for (let step = 0; step <= index; step++) {
        const shown = page.url();
        await page.getByRole("link", { name: copy.previous }).click();
        await expect(page).not.toHaveURL(shown);
      }
      const toasts = page.getByRole("region", { name: copy.notifications });
      const patryk = page.getByRole("region", { name: "Patryk", exact: true });
      const marlena = page.getByRole("region", { name: "Marlena", exact: true });
      const save = async (person: typeof patryk) => {
        await person.getByRole("button", { name: copy.save }).click();
        await expect(toasts).toContainText(copy.saved);
      };

      await expect(patryk.getByRole("textbox", { name: copy.rate })).toHaveValue(language === "pl" ? "4,3" : "4.3");
      await patryk.getByRole("textbox", { name: copy.gross }).fill("5000");
      await patryk.getByRole("textbox", { name: copy.rate }).fill(copy.rateValue);
      await save(patryk);
      await expect(patryk.locator(".income-net dd")).toContainText(copy.patrykNet[0]);
      await patryk.getByRole("textbox", { name: copy.gross }).fill("4000");
      await save(patryk);
      await expect(patryk.locator(".income-net dd")).toContainText(copy.patrykNet[1]);

      await expect(marlena.getByRole("textbox", { name: copy.social })).toHaveValue(language === "pl" ? "0,00" : "0.00");
      await marlena.getByRole("textbox", { name: copy.gross }).fill("8000");
      await marlena.getByRole("textbox", { name: copy.social }).fill("1000");
      await save(marlena);
      await expect(marlena.locator(".income-net dd")).toContainText(copy.marlenaNet);

      await page.getByText(copy.setup, { exact: true }).click();
      await expect(page.getByText(copy.setupRow)).toBeVisible();

      const sizes = await page.locator("main").locator("a, button").evaluateAll((elements) =>
        elements.filter((element) => element.getBoundingClientRect().height > 0)
          .map((element) => ({ label: element.getAttribute("aria-label") ?? element.textContent, height: element.getBoundingClientRect().height })));
      for (const size of sizes) expect(size.height, size.label ?? "").toBeGreaterThanOrEqual(MIN_TOUCH_PX);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      await page.screenshot({ path: path.join(EVIDENCE, `${language}-${width}.png`), fullPage: true, animations: "disabled" });
      expect(errors).toEqual([]);
    });
  });
});

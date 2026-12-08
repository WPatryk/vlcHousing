import fs from "node:fs";
import path from "node:path";
import { test, expect } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

test.use({ serviceWorkers: "block" });
const EVIDENCE = path.resolve("test-results/language-evidence/money_income");
const MIN_TOUCH_PX = 44;

const COPY = {
  pl: {
    language: "Polski", view: "Dochody i wpłaty", previous: "Poprzedni miesiąc", gross: /^Przychód brutto/, rate: "Kurs EUR/PLN", zusTotal: "Zapłacony ZUS razem (PLN)", zusSplit: "społeczny 1 000,00 zł · zdrowotna 630,00 zł",
    zusRefused: "ZUS razem jest niższy niż składka zdrowotna za ten miesiąc.",
    save: "Zapisz dochód", saved: "Zapisano dochód.", setup: "Ustawienia dochodów", notifications: "Powiadomienia",
    rateValue: "4,2537", patrykNet: ["16 240,16 zł", "12 496,46 zł"], marlenaNet: "6 370,00 zł", setupRows: ["Od 2026-01: Ryczałt 12 % · EUR · ZUS 2 757,34 zł (społeczny 1 926,76 zł · zdrowotna 830,58 zł)", "Od 2026-01: Skala podatkowa · PLN · zdrowotna min. 324,41 zł"],
    next: "Następny miesiąc", contributions: "Wpłaty na wspólne konto", shares: ["Patryk (66 %)", "Marlena (34 %)"],
    contribution: /^[\d\s]+,\d{2}\s€ ≈ [\d\s]+,\d{2}\szł$/, rentAt: "− 452,33 € (1 945,00 zł)", nbpRate: "kurs NBP 4,3 z 01.11",
    rentRow: "Od 2026-01: najem 3 000,00 zł · czynsz 800,00 zł · ryczałt 8,5 % · netto 1 945,00 zł",
    basis: "Jak dzielić wpłaty", lastMonth: "Tylko poprzedni miesiąc", average12: "Średnia z 12 miesięcy", fixedRate: "Stały kurs EUR/PLN",
    saveSplit: "Zapisz podział", splitSaved: "Zapisano podział.", noSplit: /^Brak dochodów obojga/,
    close: "Zamknij miesiąc", reopen: "Otwórz ponownie", closed: "Zamknięto miesiąc.", reopened: "Otwarto miesiąc ponownie.",
    closedBy: { Patryk: /^Zamknął Patryk \d{2}\.\d{2} \d{2}:\d{2}\. Podział jest zamrożony/, Marlena: /^Zamknęła Marlena \d{2}\.\d{2} \d{2}:\d{2}\. Podział jest zamrożony/ },
  },
  en: {
    language: "English", view: "Income and contributions", previous: "Previous month", gross: /^Gross income/, rate: "EUR/PLN rate", zusTotal: "ZUS paid in total (PLN)", zusSplit: "social PLN 1,000.00 · health PLN 630.00",
    zusRefused: "The ZUS total is lower than this month's health insurance.",
    save: "Save income", saved: "Income saved.", setup: "Income setup", notifications: "Notifications",
    rateValue: "4.2537", patrykNet: ["PLN 16,240.16", "PLN 12,496.46"], marlenaNet: "PLN 6,370.00", setupRows: ["From 2026-01: Lump-sum tax (ryczałt) 12 % · EUR · ZUS PLN 2,757.34 (social PLN 1,926.76 · health PLN 830.58)", "From 2026-01: Tax scale · PLN · health min. PLN 324.41"],
    next: "Next month", contributions: "Joint account contributions", shares: ["Patryk (66 %)", "Marlena (34 %)"],
    contribution: /^€[\d,]+\.\d{2}\s≈\sPLN\s[\d,]+\.\d{2}$/, rentAt: "− €452.33 (PLN 1,945.00)", nbpRate: "NBP rate 4.3 of 01/11",
    rentRow: "From 2026-01: rent PLN 3,000.00 · building fee PLN 800.00 · tax 8.5 % · net PLN 1,945.00",
    basis: "How to split contributions", lastMonth: "Last month only", average12: "12-month average", fixedRate: "Fixed EUR/PLN rate",
    saveSplit: "Save split", splitSaved: "Split saved.", noSplit: /^No income for both of you/,
    close: "Close month", reopen: "Reopen month", closed: "Month closed.", reopened: "Month reopened.",
    closedBy: { Patryk: /^Closed by Patryk \d{2}\/\d{2} \d{2}:\d{2}\. The split is frozen/, Marlena: /^Closed by Marlena \d{2}\/\d{2} \d{2}:\d{2}\. The split is frozen/ },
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
      const partner = width === 390 ? "Patryk" : "Marlena";
      await loginViaKeypad(page, partner);
      await page.goto("/?tab=money");
      await page.getByRole("button", { name: copy.view, exact: true }).click();
      for (let step = 0; step <= 2 * index; step++) {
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
      await expect(patryk.locator(".income-net dd")).toContainText(copy.nbpRate);

      await expect(marlena.getByRole("textbox", { name: copy.zusTotal })).toHaveValue("");
      await marlena.getByRole("textbox", { name: copy.gross }).fill("8000");
      await marlena.getByRole("textbox", { name: copy.zusTotal }).fill("100");
      await marlena.getByRole("button", { name: copy.save }).click();
      await expect(toasts).toContainText(copy.zusRefused);
      await marlena.getByRole("textbox", { name: copy.zusTotal }).fill("1630");
      await save(marlena);
      await expect(marlena.locator(".income-net dd")).toContainText(copy.marlenaNet);
      await expect(marlena.locator(".income-zus dd")).toContainText(copy.zusSplit);

      await page.getByText(copy.setup, { exact: true }).click();
      for (const row of copy.setupRows) await expect(page.getByText(row, { exact: true })).toBeVisible();

      for (const _step of [1, 2]) {
        const shown = page.url();
        await page.getByRole("link", { name: copy.next }).click();
        await expect(page).not.toHaveURL(shown);
      }
      const contributions = page.getByRole("region", { name: copy.contributions });
      const row = (label: string) => contributions.locator(".summary-list div").filter({ hasText: label }).locator("dd");
      const saveSplit = async (basis: string) => {
        await page.getByRole("combobox", { name: copy.basis }).selectOption({ label: basis });
        await page.getByRole("button", { name: copy.saveSplit }).click();
        await expect(toasts).toContainText(copy.splitSaved);
      };
      for (const share of copy.shares) await expect(row(share)).toHaveText(copy.contribution);
      await expect(contributions.getByText(copy.rentAt)).toBeVisible();
      await expect(contributions.getByText(copy.nbpRate)).toBeVisible();

      await page.getByText(copy.setup, { exact: true }).click();
      await expect(page.getByText(copy.rentRow)).toBeVisible();
      await expect(page.getByRole("textbox", { name: copy.fixedRate })).toHaveCount(0);
      await saveSplit(copy.lastMonth);
      await expect(contributions.getByText(copy.noSplit)).toBeVisible();
      await saveSplit(copy.average12);
      await expect(contributions.getByText(copy.rentAt)).toBeVisible();

      await contributions.getByRole("button", { name: copy.close }).click();
      await expect(toasts).toContainText(copy.closed);
      await expect(contributions.getByText(copy.closedBy[partner])).toBeVisible();
      await saveSplit(copy.lastMonth);
      for (const share of copy.shares) await expect(row(share)).toHaveText(copy.contribution);
      await contributions.getByRole("button", { name: copy.reopen }).click();
      await expect(toasts).toContainText(copy.reopened);
      await expect(contributions.getByText(copy.noSplit)).toBeVisible();
      await expect(contributions.getByRole("button", { name: copy.close })).toHaveCount(0);
      await saveSplit(copy.average12);
      await contributions.getByRole("button", { name: copy.close }).click();
      await expect(contributions.getByText(copy.closedBy[partner])).toBeVisible();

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

  test("records a joint-account payment and the person's status line changes", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
    await page.goto("/login");
    await page.getByRole("button", { name: "Polski", exact: true }).click();
    await loginViaKeypad(page, "Marlena");
    const toasts = page.getByRole("region", { name: "Powiadomienia" });
    // No earlier month has income for both, so March has no split and shows only what was paid.
    await page.goto("/?tab=money&view=income&month=2026-03");
    const contributions = page.getByRole("region", { name: COPY.pl.contributions });
    const status = (person: string) => contributions.getByRole("listitem").filter({ hasText: new RegExp(`^${person}: wpłacono`) });
    await expect(contributions.getByText(COPY.pl.noSplit)).toBeVisible();
    await expect(status("Patryk")).toHaveText("Patryk: wpłacono 0,00 €");
    await expect(contributions.getByText("Na ten miesiąc nie ma jeszcze wpłat.")).toBeVisible();

    const form = contributions.getByRole("form", { name: "Dodaj wpłatę" });
    await expect(form.getByRole("radio", { name: "Marlena" })).toBeChecked();
    await expect(form.getByLabel("Za miesiąc")).toHaveValue("2026-03");
    await expect(form.getByRole("button", { name: "Wpłać resztę" })).toHaveCount(0);
    await form.getByRole("radio", { name: "Patryk" }).check();
    await form.getByRole("textbox", { name: "Kwota (€)" }).fill("120");
    await form.getByRole("textbox", { name: "Notatka" }).fill("przelew marzec");
    await form.getByRole("button", { name: "Zapisz wpłatę" }).click();
    await expect(toasts).toContainText("Dodano wpłatę.");

    await expect(status("Patryk")).toHaveText("Patryk: wpłacono 120,00 €");
    await expect(status("Marlena")).toHaveText("Marlena: wpłacono 0,00 €");
    await expect(contributions.getByRole("list", { name: "Wpłaty w tym miesiącu" }).getByRole("listitem")).toHaveText(["przelew marzec01.11 · Patryk120,00 €"]);
    expect(errors).toEqual([]);
  });

  test("edits a joint-account payment, deletes it and restores it, and only a payment that is not deleted counts", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
    await page.goto("/login");
    await page.getByRole("button", { name: "Polski", exact: true }).click();
    await loginViaKeypad(page, "Marlena");
    const toasts = page.getByRole("region", { name: "Powiadomienia" });
    await page.goto("/?tab=money&view=income&month=2026-04");
    const contributions = page.getByRole("region", { name: COPY.pl.contributions });
    const patryk = contributions.getByRole("listitem").filter({ hasText: /^Patryk: wpłacono/ });
    const payments = contributions.getByRole("list", { name: "Wpłaty w tym miesiącu" });
    const form = contributions.getByRole("form", { name: "Dodaj wpłatę" });
    await form.getByRole("radio", { name: "Patryk" }).check();
    await form.getByRole("textbox", { name: "Kwota (€)" }).fill("75");
    await form.getByRole("textbox", { name: "Notatka" }).fill("przelew kwiecień");
    await form.getByRole("button", { name: "Zapisz wpłatę" }).click();
    await expect(toasts).toContainText("Dodano wpłatę.");

    await payments.getByRole("button", { name: /^przelew kwiecień/ }).click();
    const sheet = page.getByRole("dialog", { name: "Edytuj wpłatę" });
    await expect(sheet.getByRole("radio", { name: "Patryk" })).toBeChecked();
    await expect(sheet.getByLabel("Za miesiąc")).toHaveValue("2026-04");
    await sheet.getByRole("textbox", { name: "Kwota" }).fill("80");
    await sheet.getByRole("button", { name: "Zapisz zmiany" }).click();
    await expect(toasts).toContainText("Zapisano zmiany.");
    await expect(sheet).toHaveCount(0);
    await expect(payments.getByRole("listitem")).toHaveText(["przelew kwiecień01.11 · Patryk80,00 €"]);
    await expect(patryk).toContainText("Patryk: wpłacono 80,00 €");

    await payments.getByRole("button", { name: /^przelew kwiecień/ }).click();
    const history = sheet.locator(".expense-history li");
    await expect(history).toHaveText([/^Marlena, 01\.11 10:00: dodała wpłatę$/, /^Marlena, 01\.11 10:00: kwota 75,00\s€ → 80,00\s€$/]);
    await sheet.getByRole("button", { name: "Usuń", exact: true }).click();
    await expect(toasts).toContainText("Usunięto wpłatę.");
    await expect(sheet).toHaveCount(0);
    await expect(contributions.getByText("Na ten miesiąc nie ma jeszcze wpłat.")).toBeVisible();
    await expect(patryk).toContainText("Patryk: wpłacono 0,00 €");

    await contributions.getByText("Usunięte w tym miesiącu: 1").click();
    await contributions.getByRole("button", { name: "Przywróć: przelew kwiecień" }).click();
    await expect(toasts).toContainText("Przywrócono wpłatę.");
    await expect(payments.getByRole("listitem")).toHaveText(["przelew kwiecień01.11 · Patryk80,00 €"]);
    await expect(patryk).toContainText("Patryk: wpłacono 80,00 €");
    expect(errors).toEqual([]);
  });

  test("records a forwarded Warsaw rent transfer in zł without changing Patryk's paid line", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
    await page.goto("/login");
    await page.getByRole("button", { name: "Polski", exact: true }).click();
    await loginViaKeypad(page, "Patryk");
    const toasts = page.getByRole("region", { name: "Powiadomienia" });
    await page.goto("/?tab=money&view=income&month=2026-05");
    const contributions = page.getByRole("region", { name: COPY.pl.contributions });
    const patryk = contributions.getByRole("listitem").filter({ hasText: /^Patryk: wpłacono/ });
    await expect(patryk).toContainText("Patryk: wpłacono 0,00 €");

    const form = contributions.getByRole("form", { name: "Dodaj wpłatę" });
    await form.getByRole("radio", { name: "Najem Warszawa" }).check();
    await expect(form.getByRole("button", { name: "Wpłać resztę" })).toHaveCount(0);
    await expect(form.getByRole("textbox", { name: "Kurs EUR/PLN" })).toHaveValue("4,3");
    await form.getByRole("textbox", { name: "Kwota (zł)" }).fill("3500");
    await form.getByRole("button", { name: "Zapisz wpłatę" }).click();
    await expect(toasts).toContainText("Dodano wpłatę.");

    await expect(contributions.getByRole("list", { name: "Wpłaty w tym miesiącu" }).getByRole("listitem")).toHaveText(["Wpłata01.11 · Najem Warszawa3 500,00 zł (813,95 €)"]);
    await expect(patryk).toContainText("Patryk: wpłacono 0,00 €");
    const rentLine = contributions.getByRole("listitem").filter({ hasText: /^Najem Warszawa: / });
    await expect(rentLine).toHaveText("Najem Warszawa: przekazano 3 500,00 zł z 1 945,00 zł · nadwyżka 1 555,00 zł");

    await page.goto("/?tab=money&view=income&month=2026-06");
    await form.getByRole("radio", { name: "Najem Warszawa" }).check();
    await form.getByRole("textbox", { name: "Kwota (zł)" }).fill("1000");
    await form.getByRole("button", { name: "Zapisz wpłatę" }).click();
    await expect(toasts).toContainText("Dodano wpłatę.");
    await expect(rentLine).toHaveText("Najem Warszawa: przekazano 1 000,00 zł z 1 945,00 zł · brakuje 945,00 zł");
    await form.getByRole("button", { name: "Przekaż resztę" }).click();
    await expect(form.getByRole("textbox", { name: "Kwota (zł)" })).toHaveValue("945,00");
    expect(errors).toEqual([]);
  });

  test("a recorded payment pre-fills the paid-in field of the next balance check by its date", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 390, height: 844 });
    await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
    await page.goto("/login");
    await page.getByRole("button", { name: "Polski", exact: true }).click();
    await loginViaKeypad(page, "Marlena");
    const toasts = page.getByRole("region", { name: "Powiadomienia" });
    await page.goto("/?tab=money&view=income&month=2026-09");
    await page.getByText("Saldo konta wspólnego", { exact: true }).click();
    const check = page.getByRole("form", { name: "Nowe sprawdzenie" });
    await check.getByLabel("Data").fill("2026-10-15");
    await check.getByRole("textbox", { name: "Saldo (€)" }).fill("1000");
    await check.getByRole("button", { name: "Zapisz saldo" }).click();
    await expect(toasts).toContainText("Zapisano saldo.");

    const payment = page.getByRole("region", { name: COPY.pl.contributions }).getByRole("form", { name: "Dodaj wpłatę" });
    await payment.getByLabel("Data").fill("2026-10-20");
    await payment.getByRole("radio", { name: "Patryk" }).check();
    await payment.getByRole("textbox", { name: "Kwota (€)" }).fill("55");
    await payment.getByRole("button", { name: "Zapisz wpłatę" }).click();
    await expect(toasts).toContainText("Dodano wpłatę.");

    // The payment is for September but counts by its October bank date.
    await check.getByLabel("Data").fill("2026-10-25");
    await expect(check.getByRole("textbox", { name: /^Wpłaty składek od ostatniego sprawdzenia/ })).toHaveValue("55,00");
    expect(errors).toEqual([]);
  });
});

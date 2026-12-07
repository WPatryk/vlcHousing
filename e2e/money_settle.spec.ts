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
    opening: ["Saldo początkowe", "14.11", "Marlena +9 000,00 zł"], paidBy: "zapłacił Patryk · 40,00 €", effect: "Marlena +12,27 €",
    split: "Patryk 69 % · Marlena 31 % · na żywo", date: "Data", income: "Dochody i wpłaty", gross: /^Przychód brutto/, zusTotal: "Zapłacony ZUS razem (PLN)",
    saveIncome: "Zapisz dochód", incomeSaved: "Zapisano dochód.", setup: "Ustawienia dochodów", basis: "Jak dzielić wpłaty", lastMonth: "Tylko poprzedni miesiąc",
    saveSplit: "Zapisz podział", splitSaved: "Zapisano podział.", next: "Następny miesiąc", december: "grudzień 2026",
    addPayback: "Dodaj zwrot", settleAll: "Wyrównaj", note: "Notatka", savePayback: "Zapisz zwrot", paybackAdded: "Dodano zwrot.", settled: "Jesteście rozliczeni.",
    paidBack: "Marlena zwróciła", deletePayback: "Usuń zwrot", deleted: "Usunięte zwroty w tym miesiącu", restore: "Przywróć", paybackEffect: /^Patryk \+[\d\s]+,\d{2}\szł$/,
  },
  en: {
    language: "English", add: "Add", expense: "Expense", addTitle: "Add an expense", amount: "Amount", note: "Note", save: "Save expense",
    added: "Expense added.", notifications: "Notifications", view: "Settling up", balance: "Balance", entries: "Entries this month",
    hero: /^Marlena owes Patryk €[\d,]+\.\d{2} ≈ PLN\s[\d,]+\.\d{2}$/, nbpRate: "NBP rate 4.3 of 01/11",
    opening: ["Opening balance", "14/11", "Marlena +PLN 9,000.00"], paidBy: "paid by Patryk · €40.00", effect: "Marlena +€12.27",
    split: "Patryk 69 % · Marlena 31 % · live", date: "Date", income: "Income and contributions", gross: /^Gross income/, zusTotal: "ZUS paid in total (PLN)",
    saveIncome: "Save income", incomeSaved: "Income saved.", setup: "Income setup", basis: "How to split contributions", lastMonth: "Last month only",
    saveSplit: "Save split", splitSaved: "Split saved.", next: "Next month", december: "December 2026",
    addPayback: "Add a payback", settleAll: "Settle the whole balance", note: "Note", savePayback: "Save payback", paybackAdded: "Payback added.", settled: "You are settled up.",
    paidBack: "Marlena paid back", deletePayback: "Delete payback", deleted: "Deleted paybacks this month", restore: "Restore", paybackEffect: /^Patryk \+PLN\s[\d,]+\.\d{2}$/,
  },
};
const EDIT_COPY = {
  pl: {
    language: "Polski", notifications: "Powiadomienia", entries: "Wpisy w tym miesiącu", balance: "Saldo", addPayback: "Dodaj zwrot", amount: "Kwota", note: "Notatka",
    savePayback: "Zapisz zwrot", paybackAdded: "Dodano zwrot.", editPayback: "Edytuj zwrot", editOpening: "Edytuj saldo początkowe", openingName: "Saldo początkowe",
    saveChanges: "Zapisz zmiany", saved: "Zapisano zmiany.", delete: "Usuń", paybackDeleted: "Usunięto zwrot.",
    paybackEffect: /^Patryk \+150,00\szł$/, paybackAddRecord: "Patryk, ", paybackAddText: "dodał zwrot", paybackEditText: /kwota 100,00\szł → 150,00\szł/,
    openingEffect: /^Marlena \+9\s100,00\szł$/, openingBackEffect: /^Marlena \+9\s000,00\szł$/, openingEditText: /kwota 9\s000,00\szł → 9\s100,00\szł/,
  },
  en: {
    language: "English", notifications: "Notifications", entries: "Entries this month", balance: "Balance", addPayback: "Add a payback", amount: "Amount", note: "Note",
    savePayback: "Save payback", paybackAdded: "Payback added.", editPayback: "Edit payback", editOpening: "Edit opening balance", openingName: "Opening balance",
    saveChanges: "Save changes", saved: "Changes saved.", delete: "Delete", paybackDeleted: "Payback deleted.",
    paybackEffect: /^Patryk \+PLN\s150\.00$/, paybackAddRecord: "Patryk, ", paybackAddText: "added the payback", paybackEditText: /amount PLN\s100\.00 → PLN\s150\.00/,
    openingEffect: /^Marlena \+PLN\s9,100\.00$/, openingBackEffect: /^Marlena \+PLN\s9,000\.00$/, openingEditText: /amount PLN\s9,000\.00 → PLN\s9,100\.00/,
  },
};
const JOINT_COPY = {
  pl: {
    language: "Polski", notifications: "Powiadomienia", balance: "Saldo", joint: "Konto wspólne", addJoint: "Dodaj wpis konta wspólnego", amount: "Kwota (€)", note: "Notatka",
    save: "Zapisz wpis", added: "Dodano wpis.", editJoint: "Edytuj wpis konta wspólnego", editAmount: "Kwota", saveChanges: "Zapisz zmiany", saved: "Zapisano zmiany.",
    close: "Zamknij", deleteJoint: "Usuń wpis", deleted: "Usunięto wpis.", deletedList: "Usunięte wpisy konta wspólnego w tym miesiącu", restore: "Przywróć", restored: "Przywrócono wpis.",
    repayment: "Oddane na konto wspólne", settleAll: "Wyrównaj: Marlena", owedLine: /^Marlena oddaje na konto wspólne: 19,77\s€$/, editedLine: /^Marlena oddaje na konto wspólne: 20,00\s€$/,
    purchaseEffect: /^Marlena \+20,00\s€$/, addText: "dodał wpis", editText: /kwota 19,77\s€ → 20,00\s€/, amountTyped: "19,77", settleAllAmount: "20,00",
    today: "Rozliczenie",
  },
  en: {
    language: "English", notifications: "Notifications", balance: "Balance", joint: "Joint account", addJoint: "Add a joint-account entry", amount: "Amount (€)", note: "Note",
    save: "Save entry", added: "Entry added.", editJoint: "Edit joint-account entry", editAmount: "Amount", saveChanges: "Save changes", saved: "Changes saved.",
    close: "Close", deleteJoint: "Delete entry", deleted: "Entry deleted.", deletedList: "Deleted joint-account entries this month", restore: "Restore", restored: "Entry restored.",
    repayment: "Paid back to the joint account", settleAll: "Pay back all: Marlena", owedLine: /^Marlena owes the joint account: €19\.77$/, editedLine: /^Marlena owes the joint account: €20\.00$/,
    purchaseEffect: /^Marlena \+€20\.00$/, addText: "added the entry", editText: /amount €19\.77 → €20\.00/, amountTyped: "19.77", settleAllAmount: "20.00",
    today: "Settling up",
  },
};
const RUNS = [["pl", 390], ["pl", 1440], ["en", 390], ["en", 1440]] as const;

test.describe("settling up on Pieniądze", () => {
  for (const [language, width] of RUNS) {
    test(`see the balance, the opening balance and a personal expense's effect, then pay back, delete and restore in ${language} at ${width}px`, async ({ page }) => {
      const copy = COPY[language];
      const note = `Rozliczenie ${language} ${width}`;
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: copy.language, exact: true }).click();
      await loginViaKeypad(page, "Patryk");
      const toasts = page.getByRole("region", { name: copy.notifications });
      await page.goto("/?tab=money&view=income&month=2026-01");
      for (const [person, gross] of [["Patryk", "5000"], ["Marlena", "8000"]]) {
        const region = page.getByRole("region", { name: person, exact: true });
        await region.getByRole("textbox", { name: copy.gross }).fill(gross);
        if (person === "Marlena") await region.getByRole("textbox", { name: copy.zusTotal }).fill("720");
        await region.getByRole("button", { name: copy.saveIncome }).click();
        await expect(toasts).toContainText(copy.incomeSaved);
      }
      await page.getByText(copy.setup, { exact: true }).click();
      await page.getByRole("combobox", { name: copy.basis }).selectOption({ label: copy.lastMonth });
      await page.getByRole("button", { name: copy.saveSplit }).click();
      await expect(toasts).toContainText(copy.splitSaved);

      await page.getByRole("button", { name: copy.add, exact: true }).click();
      await page.getByRole("button", { name: copy.expense, exact: true }).click();
      const addSheet = page.getByRole("dialog", { name: copy.addTitle });
      await addSheet.getByRole("textbox", { name: copy.amount }).fill("40");
      await addSheet.getByRole("button", { name: "Kawa i herbata", exact: true }).click();
      await addSheet.getByLabel(copy.date).fill("2026-02-10");
      await addSheet.getByRole("textbox", { name: copy.note }).fill(note);
      await addSheet.getByRole("radio", { name: "Patryk" }).check();
      await addSheet.getByRole("button", { name: copy.save, exact: true }).click();
      await expect(toasts).toContainText(copy.added);

      await page.goto("/?tab=money&view=settle&month=2026-02");
      const entries = page.getByRole("region", { name: copy.entries });
      await expect(entries.locator("p.meter-note").first()).toHaveText(copy.split);
      const added = entries.getByRole("listitem").filter({ hasText: note });
      await expect(added.locator(".meter-note")).toContainText(copy.paidBy);
      await expect(added.locator(".settle-effect")).toHaveText(copy.effect);

      await page.goto("/?tab=money&view=settle");
      const hero = page.getByRole("region", { name: copy.balance });
      await expect(hero.locator(".settle-total")).toHaveText(copy.hero);
      await expect(hero.getByText(copy.nbpRate)).toBeVisible();
      const [openingName, openingDate, openingEffect] = copy.opening;
      const opening = entries.getByRole("listitem").first();
      await expect(opening.locator(".settle-entry-name")).toHaveText(openingName);
      await expect(opening.locator(".meter-note")).toHaveText(openingDate);
      await expect(opening.locator(".settle-effect")).toHaveText(openingEffect);

      const paybackNote = `Zwrot ${language} ${width}`;
      const plnDigits = (text: string) => text.split("≈")[1].replace(/\D/g, "");
      const owedPln = plnDigits(await hero.locator(".settle-total").innerText());
      const paybackForm = page.getByRole("form", { name: copy.addPayback });
      await expect(paybackForm.getByRole("radio", { name: "Patryk" })).toBeChecked();
      await paybackForm.getByRole("button", { name: copy.settleAll }).click();
      await expect(paybackForm.getByRole("radio", { name: "Marlena" })).toBeChecked();
      await expect(paybackForm.getByRole("combobox")).toHaveValue("PLN");
      expect((await paybackForm.getByRole("textbox", { name: copy.amount }).inputValue()).replace(/\D/g, "")).toBe(owedPln);
      await paybackForm.getByRole("textbox", { name: copy.note }).fill(paybackNote);
      await paybackForm.getByRole("button", { name: copy.savePayback }).click();
      await expect(toasts).toContainText(copy.paybackAdded);
      await expect(hero.locator(".settle-total")).toHaveText(copy.settled);
      await expect(paybackForm.getByRole("button", { name: copy.settleAll })).toHaveCount(0);
      const payback = entries.getByRole("listitem").filter({ hasText: paybackNote });
      await expect(payback.locator(".meter-note")).toContainText(copy.paidBack);
      await expect(payback.locator(".settle-effect")).toHaveText(copy.paybackEffect);

      await payback.getByRole("button", { name: `${copy.deletePayback}: ${paybackNote}` }).click();
      await expect(hero.locator(".settle-total")).toHaveText(copy.hero);
      await expect(payback).toHaveCount(0);
      await entries.getByText(copy.deleted).click();
      await entries.getByRole("button", { name: `${copy.restore}: ${paybackNote}` }).click();
      await expect(hero.locator(".settle-total")).toHaveText(copy.settled);
      await expect(payback.locator(".settle-effect")).toHaveText(copy.paybackEffect);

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

      await payback.getByRole("button", { name: `${copy.deletePayback}: ${paybackNote}` }).click();
      await expect(hero.locator(".settle-total")).toHaveText(copy.hero);

      const shown = page.url();
      await page.getByRole("link", { name: copy.next }).click();
      await expect(page).not.toHaveURL(shown);
      await expect(page.getByRole("navigation", { name: language === "pl" ? "Miesiąc" : "Month" })).toContainText(new RegExp(copy.december, "i"));
      await expect(entries.getByText(openingName)).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  for (const [language, width] of RUNS) {
    test(`edit a payback and the opening balance, with their change history, in ${language} at ${width}px`, async ({ page }) => {
      const copy = EDIT_COPY[language];
      const note = `Edycja ${language} ${width}`;
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: copy.language, exact: true }).click();
      await loginViaKeypad(page, "Patryk");
      const toasts = page.getByRole("region", { name: copy.notifications });
      await page.goto("/?tab=money&view=settle");
      const entries = page.getByRole("region", { name: copy.entries });
      const heroTotal = page.getByRole("region", { name: copy.balance }).locator(".settle-total");

      const paybackForm = page.getByRole("form", { name: copy.addPayback });
      await paybackForm.getByRole("radio", { name: "Marlena" }).check();
      await paybackForm.getByRole("textbox", { name: copy.amount }).fill("100");
      await paybackForm.getByRole("textbox", { name: copy.note }).fill(note);
      await paybackForm.getByRole("button", { name: copy.savePayback }).click();
      await expect(toasts).toContainText(copy.paybackAdded);
      const payback = entries.getByRole("listitem").filter({ hasText: note });
      const balanceBefore = await heroTotal.allInnerTexts();

      await payback.getByRole("button", { name: new RegExp(`^${note}`) }).click();
      const paybackSheet = page.getByRole("dialog", { name: copy.editPayback });
      await expect(paybackSheet.getByRole("radio", { name: "Marlena" })).toBeChecked();
      await paybackSheet.getByRole("textbox", { name: copy.amount }).fill("150");
      await paybackSheet.getByRole("button", { name: copy.saveChanges }).click();
      await expect(toasts).toContainText(copy.saved);
      await expect(paybackSheet).toHaveCount(0);
      await expect(payback.locator(".settle-effect")).toHaveText(copy.paybackEffect);
      await expect(heroTotal).not.toHaveText(balanceBefore);

      await payback.getByRole("button", { name: new RegExp(`^${note}`) }).click();
      const history = paybackSheet.locator(".expense-history li");
      await expect(history.nth(0)).toContainText(copy.paybackAddText);
      await expect(history.nth(1)).toContainText(copy.paybackAddRecord);
      await expect(history.nth(1)).toContainText(copy.paybackEditText);
      if (width === 1440) expect((await paybackSheet.boundingBox())!.width).toBeLessThan(width);
      else expect((await paybackSheet.boundingBox())!.width).toBe(width);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      await page.screenshot({ path: path.join(EVIDENCE, `edit-${language}-${width}.png`), animations: "disabled" });
      await paybackSheet.getByRole("button", { name: copy.delete, exact: true }).click();
      await expect(toasts).toContainText(copy.paybackDeleted);
      await expect(payback).toHaveCount(0);

      const opening = entries.getByRole("listitem").filter({ hasText: copy.openingName });
      await opening.getByRole("button").click();
      const openingSheet = page.getByRole("dialog", { name: copy.editOpening });
      await expect(openingSheet.getByRole("radio", { name: "Marlena" })).toBeChecked();
      await openingSheet.getByRole("textbox", { name: copy.amount }).fill("9100");
      await openingSheet.getByRole("button", { name: copy.saveChanges }).click();
      await expect(toasts).toContainText(copy.saved);
      await expect(opening.locator(".settle-effect")).toHaveText(copy.openingEffect);

      await opening.getByRole("button").click();
      await expect(openingSheet.locator(".expense-history li").last()).toContainText(copy.openingEditText);
      await openingSheet.getByRole("textbox", { name: copy.amount }).fill("9000");
      await openingSheet.getByRole("button", { name: copy.saveChanges }).click();
      await expect(openingSheet).toHaveCount(0);
      await expect(opening.locator(".settle-effect")).toHaveText(copy.openingBackEffect);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      expect(errors).toEqual([]);
    });
  }

  for (const [language, width] of RUNS) {
    test(`record a private purchase with the joint card, edit, delete and restore it, then pay it back with one tap in ${language} at ${width}px`, async ({ page }) => {
      const copy = JOINT_COPY[language];
      const note = `Alcampo ${language} ${width}`;
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: copy.language, exact: true }).click();
      await loginViaKeypad(page, "Patryk");
      const toasts = page.getByRole("region", { name: copy.notifications });
      await page.goto("/?tab=money&view=settle");
      const jointLine = page.getByRole("region", { name: copy.balance }).locator(".settle-joint");
      const jointEntries = page.getByRole("region", { name: copy.joint, exact: true });
      const form = page.getByRole("form", { name: copy.addJoint });
      await expect(jointLine).toHaveCount(0);

      await form.getByRole("radio", { name: "Marlena" }).check();
      await form.getByRole("textbox", { name: copy.amount }).fill(copy.amountTyped);
      await form.getByRole("textbox", { name: copy.note }).fill(note);
      await form.getByRole("button", { name: copy.save }).click();
      await expect(toasts).toContainText(copy.added);
      await expect(jointLine).toHaveText(copy.owedLine);

      await page.goto("/?tab=today");
      await expect(page.getByRole("article", { name: copy.today }).locator(".settle-joint")).toHaveText(copy.owedLine);
      await page.goto("/?tab=money&view=settle");

      const entry = jointEntries.getByRole("listitem").filter({ hasText: note });
      await entry.getByRole("button", { name: new RegExp(`^${note}`) }).click();
      const sheet = page.getByRole("dialog", { name: copy.editJoint });
      await expect(sheet.getByRole("radio", { name: "Marlena" })).toBeChecked();
      await sheet.getByRole("textbox", { name: copy.editAmount }).fill("20");
      await sheet.getByRole("button", { name: copy.saveChanges }).click();
      await expect(toasts).toContainText(copy.saved);
      await expect(sheet).toHaveCount(0);
      await expect(entry.locator(".settle-effect")).toHaveText(copy.purchaseEffect);
      await expect(jointLine).toHaveText(copy.editedLine);

      await entry.getByRole("button", { name: new RegExp(`^${note}`) }).click();
      const history = sheet.locator(".expense-history li");
      await expect(history.nth(0)).toContainText(copy.addText);
      await expect(history.nth(1)).toContainText(copy.editText);
      await sheet.getByRole("button", { name: copy.close }).click();
      await expect(sheet).toHaveCount(0);

      await entry.getByRole("button", { name: `${copy.deleteJoint}: ${note}` }).click();
      await expect(toasts).toContainText(copy.deleted);
      await expect(entry).toHaveCount(0);
      await expect(jointLine).toHaveCount(0);
      await jointEntries.getByText(copy.deletedList).click();
      await jointEntries.getByRole("button", { name: `${copy.restore}: ${note}` }).click();
      await expect(toasts).toContainText(copy.restored);
      await expect(jointLine).toHaveText(copy.editedLine);

      await form.getByRole("button", { name: copy.settleAll }).click();
      await expect(form.getByRole("radio", { name: copy.repayment })).toBeChecked();
      await expect(form.getByRole("radio", { name: "Marlena" })).toBeChecked();
      await expect(form.getByRole("textbox", { name: copy.amount })).toHaveValue(copy.settleAllAmount);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      await page.screenshot({ path: path.join(EVIDENCE, `joint-${language}-${width}.png`), fullPage: true, animations: "disabled" });
      await form.getByRole("button", { name: copy.save }).click();
      await expect(toasts).toContainText(copy.added);
      await expect(jointLine).toHaveCount(0);
      await expect(form.getByRole("button", { name: copy.settleAll })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("a payback saved but whose answer was lost says it may be saved, keeps the form, and a second save adds nothing", async ({ page }) => {
    const copy = EDIT_COPY.pl;
    const note = "Zwrot bez odpowiedzi";
    await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
    await page.goto("/login");
    await page.getByRole("button", { name: copy.language, exact: true }).click();
    await loginViaKeypad(page, "Patryk");
    await page.goto("/?tab=money&view=settle");
    const toasts = page.getByRole("region", { name: copy.notifications });
    let isAnswerDropped = false;
    await page.route("**/*", async (route) => {
      if (isAnswerDropped || !route.request().headers()["next-action"] || !route.request().postData()?.includes(note)) return route.continue();
      isAnswerDropped = true;
      await route.fetch();
      await route.abort();
    });

    const paybackForm = page.getByRole("form", { name: copy.addPayback });
    await paybackForm.getByRole("radio", { name: "Marlena" }).check();
    await paybackForm.getByRole("textbox", { name: copy.amount }).fill("100");
    await paybackForm.getByRole("textbox", { name: copy.note }).fill(note);
    await paybackForm.getByRole("button", { name: copy.savePayback }).click();

    await expect(toasts).toContainText("Brak odpowiedzi. Mogło się zapisać: sprawdź listę. Jeśli wpisu nie ma, naciśnij Zapisz jeszcze raz (nie doda się podwójnie).");
    await expect(paybackForm.getByRole("textbox", { name: copy.note })).toHaveValue(note);
    await paybackForm.getByRole("button", { name: copy.savePayback }).click();
    await expect(toasts).toContainText(copy.paybackAdded);
    await expect(page.getByRole("region", { name: copy.entries }).getByRole("listitem").filter({ hasText: note })).toHaveCount(1);
  });
});

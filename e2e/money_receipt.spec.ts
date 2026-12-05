import { test, expect, type Locator, type Page } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import { ERROR_PHOTO_WIDTH_PX, NOT_EUR_PHOTO_WIDTH_PX, UNREADABLE_PHOTO_WIDTH_PX } from "./fake_gemini";

test.use({ serviceWorkers: "block" });
const RECEIPT_PHOTO_WIDTH_PX = 40;
const PHOTO_HEIGHT_PX = 60;

const COPY = {
  pl: {
    language: "Polski", partner: "Marlena" as const, add: "Dodaj", expense: "Wydatek", addTitle: "Dodaj wydatek", scan: "Zeskanuj paragon",
    reviewTitle: "Sprawdź paragon", shop: "Sklep", date: "Data", joint: "Konto wspólne", lines: "Pozycje z paragonu", amount: "Kwota",
    translations: ["Mleko", "Kawa mielona", "Torba"], amounts: ["5,40", "2,95", "0,15"], personal: "Prywatne",
    sums: ["Suma pozycji: 8,50 €", "Suma na paragonie: 8,50 €"], changedSum: "Suma pozycji: 9,10 €", removeBag: "Usuń: BOLSA",
    totalsDiffer: "Pozycje nie sumują się do sumy z paragonu. Sprawdź ceny.",
    unreadable: "Nie udało się odczytać paragonu. Zrób wyraźniejsze zdjęcie albo wpisz wydatek ręcznie.",
    notEur: "Ten paragon nie jest w euro. Wydatki zapisujemy tylko w €, więc wpisz go ręcznie.",
  },
  en: {
    language: "English", partner: "Patryk" as const, add: "Add", expense: "Expense", addTitle: "Add an expense", scan: "Scan a receipt",
    reviewTitle: "Check the receipt", shop: "Shop", date: "Date", joint: "Joint account", lines: "Receipt lines", amount: "Amount",
    translations: ["Milk", "Ground coffee", "Bag"], amounts: ["5.40", "2.95", "0.15"], personal: "Personal",
    sums: ["Lines: €8.50", "Receipt total: €8.50"], changedSum: "Lines: €9.10", removeBag: "Remove: BOLSA",
    totalsDiffer: "The lines do not add up to the receipt total. Check the prices.",
    unreadable: "Could not read the receipt. Take a clearer photo or enter the expense by hand.",
    notEur: "This receipt is not in euros. Expenses are saved only in €, so enter it by hand.",
  },
};
const LINE_TEXTS = ["LECHE ENTERA 6X1L", "CAFE MOLIDO", "BOLSA"];
const SUBCATEGORIES = ["Zakupy spożywcze", "Kawa i herbata", "Inne"];

const SAVE_COPY = {
  pl: {
    save: "Zapisz", saved: "Zapisano paragon.", notifications: "Powiadomienia", balance: "Saldo", deleteEntry: "Usuń wpis",
    expenses: [["Kawa i herbata", "2,95 €"], ["Inne", "0,15 €"]], owedLine: /^Marlena oddaje na konto wspólne: 5,40\s€$/,
  },
  en: {
    save: "Save", saved: "Receipt saved.", notifications: "Notifications", balance: "Balance", deleteEntry: "Delete entry",
    expenses: [["Kawa i herbata", "€2.95"], ["Inne", "€0.15"]], owedLine: /^Patryk owes the joint account: €5\.40$/,
  },
};

type Copy = (typeof COPY)["pl"];

async function openAddSheet(page: Page, copy: Copy, width: number) {
  await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
  await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
  await page.goto("/login");
  await page.getByRole("button", { name: copy.language, exact: true }).click();
  await loginViaKeypad(page, copy.partner);
  await page.goto("/?tab=money");
  await page.getByRole("button", { name: copy.add, exact: true }).click();
  await page.getByRole("button", { name: copy.expense, exact: true }).click();
  return page.getByRole("dialog", { name: copy.addTitle });
}

/** Picks a plain white photo of the given width through the scan button; the fake Gemini answers by width. */
async function scanPhoto(page: Page, sheet: Locator, copy: Copy, photoWidth: number) {
  const photo = await page.evaluate(([width, height]) => {
    const canvas = document.createElement("canvas");
    Object.assign(canvas, { width, height });
    const context = canvas.getContext("2d")!;
    context.fillStyle = "#fff";
    context.fillRect(0, 0, width, height);
    return canvas.toDataURL("image/png").split(",")[1];
  }, [photoWidth, PHOTO_HEIGHT_PX]);
  const chooser = page.waitForEvent("filechooser");
  await sheet.getByLabel(copy.scan, { exact: true }).click();
  await (await chooser).setFiles({ name: "paragon.png", mimeType: "image/png", buffer: Buffer.from(photo, "base64") });
}

test.describe("receipt scanning on Dodaj wydatek", () => {
  for (const language of ["pl", "en"] as const) {
    for (const width of [390, 1440]) {
      test(`a scanned receipt opens the review screen in ${language} at ${width}px`, async ({ page }) => {
        const copy = COPY[language];
        const errors: string[] = [];
        page.on("pageerror", (error) => errors.push(error.message));
        await scanPhoto(page, await openAddSheet(page, copy, width), copy, RECEIPT_PHOTO_WIDTH_PX);

        const review = page.getByRole("dialog", { name: copy.reviewTitle });
        await expect(review.getByRole("textbox", { name: copy.shop })).toHaveValue("Mercadona");
        await expect(review.getByLabel(copy.date)).toHaveValue("2026-10-31");
        await expect(review.getByRole("radio", { name: copy.joint })).toBeChecked();
        const lines = review.getByRole("list", { name: copy.lines }).getByRole("listitem");
        await expect(lines.locator(":scope > fieldset > legend")).toHaveText(LINE_TEXTS);
        for (const [index, line] of (await lines.all()).entries()) {
          await expect(line).toContainText(copy.translations[index]);
          await expect(line.getByRole("textbox", { name: copy.amount })).toHaveValue(copy.amounts[index]);
          await expect(line.getByRole("combobox").nth(1).locator("option:checked")).toHaveText(SUBCATEGORIES[index]);
        }
        await expect(review.locator(".receipt-totals span")).toHaveText(copy.sums);
        await expect(review.getByText(copy.totalsDiffer)).toBeHidden();

        const milk = review.getByRole("group", { name: LINE_TEXTS[0] });
        await milk.getByRole("checkbox", { name: copy.personal }).check();
        await expect(milk.getByRole("radio", { name: copy.partner })).toBeChecked();
        await milk.getByRole("textbox", { name: copy.amount }).fill("6");
        await expect(review.locator(".receipt-totals span").first()).toHaveText(copy.changedSum);
        await expect(review.getByText(copy.totalsDiffer)).toBeVisible();
        await review.getByRole("button", { name: copy.removeBag, exact: true }).click();
        await expect(lines.locator(":scope > fieldset > legend")).toHaveText(LINE_TEXTS.slice(0, 2));

        expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
        expect(errors).toEqual([]);
      });
    }
  }

  for (const [name, photoWidth, message] of [
    ["a receipt not in euros", NOT_EUR_PHOTO_WIDTH_PX, "notEur"],
    ["an unreadable photo", UNREADABLE_PHOTO_WIDTH_PX, "unreadable"],
    ["an AI error", ERROR_PHOTO_WIDTH_PX, "unreadable"],
  ] as const) {
    for (const language of ["pl", "en"] as const) {
      test(`${name} leaves the empty sheet with a message in ${language}`, async ({ page }) => {
        const copy = COPY[language];
        const sheet = await openAddSheet(page, copy, 390);
        await scanPhoto(page, sheet, copy, photoWidth);

        await expect(sheet.getByRole("alert")).toHaveText(copy[message]);
        await expect(sheet.getByRole("textbox", { name: copy.amount })).toHaveValue("");
        await expect(page.getByRole("dialog", { name: copy.reviewTitle })).toBeHidden();
      });
    }
  }

  for (const [language, width] of [["pl", 390], ["en", 1440]] as const) {
    test(`saving a receipt with a personal line adds the expenses to Budżet and the purchase to Rozliczenie in ${language} at ${width}px`, async ({ page }) => {
      const copy = COPY[language];
      const save = SAVE_COPY[language];
      const shop = `Mercadona ${language}`;
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await scanPhoto(page, await openAddSheet(page, copy, width), copy, RECEIPT_PHOTO_WIDTH_PX);
      const review = page.getByRole("dialog", { name: copy.reviewTitle });
      await review.getByRole("textbox", { name: copy.shop }).fill(shop);
      await review.getByRole("group", { name: LINE_TEXTS[0] }).getByRole("checkbox", { name: copy.personal }).check();
      await review.getByRole("button", { name: save.save, exact: true }).click();

      await expect(page.getByRole("region", { name: save.notifications })).toContainText(save.saved);
      await expect(review).toBeHidden();
      await page.goto("/?tab=money&month=2026-10");
      const rows = page.getByRole("button", { name: new RegExp(shop) });
      await expect(rows).toHaveCount(2);
      for (const [subcategory, amount] of save.expenses) await expect(rows.filter({ hasText: subcategory })).toContainText(amount);

      await page.goto("/?tab=money&view=settle&month=2026-10");
      await expect(page.getByRole("region", { name: save.balance }).locator(".settle-joint")).toHaveText(save.owedLine);
      const purchase = page.getByRole("region", { name: copy.joint, exact: true }).getByRole("listitem").filter({ hasText: `${shop}: ${copy.translations[0]}` });
      await expect(purchase).toHaveCount(1);
      // Deleted again so the joint-account balance other specs start from stays empty.
      await purchase.getByRole("button", { name: new RegExp(`^${save.deleteEntry}: ${shop}`) }).click();
      await expect(purchase).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  test("a receipt saved but whose answer was lost says it may be saved, and a second Zapisz adds nothing", async ({ page }) => {
    const copy = COPY.pl;
    const save = SAVE_COPY.pl;
    const shop = "Mercadona bez odpowiedzi";
    await scanPhoto(page, await openAddSheet(page, copy, 390), copy, RECEIPT_PHOTO_WIDTH_PX);
    let isAnswerDropped = false;
    await page.route("**/*", async (route) => {
      if (isAnswerDropped || !route.request().headers()["next-action"] || !route.request().postData()?.includes(shop)) return route.continue();
      isAnswerDropped = true;
      await route.fetch();
      await route.abort();
    });
    const review = page.getByRole("dialog", { name: copy.reviewTitle });
    await review.getByRole("textbox", { name: copy.shop }).fill(shop);
    await review.getByRole("button", { name: save.save, exact: true }).click();

    await expect(review.getByRole("alert")).toHaveText("Brak odpowiedzi. Mogło się zapisać: sprawdź listę. Jeśli wpisu nie ma, naciśnij Zapisz jeszcze raz (nie doda się podwójnie).");
    await review.getByRole("button", { name: save.save, exact: true }).click();
    await expect(page.getByRole("region", { name: save.notifications })).toContainText(save.saved);
    await page.goto("/?tab=money&month=2026-10");
    await expect(page.getByRole("button", { name: new RegExp(shop) })).toHaveCount(3);
  });
});

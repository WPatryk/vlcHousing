import { test, expect, type Locator } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import fs from "node:fs";
import path from "node:path";

const EVIDENCE = path.resolve(".scratch/plain-language-en-pl/evidence/83/browser");
const MIN_TOUCH_PX = 44;
const JOURNEY_TIMEOUT_MS = 180_000;
test.use({ serviceWorkers: "block" });

async function measure(container: Locator) {
  return container.locator('button, input:not([type="hidden"]), select, textarea, a').evaluateAll(elements => elements.map(element => {
    const input = element as HTMLInputElement;
    const target = input.type === "checkbox" ? input.closest("label") ?? input.labels?.[0] ?? input : element;
    const box = target.getBoundingClientRect();
    return { label: element.getAttribute("aria-label") ?? input.labels?.[0]?.textContent?.trim() ?? element.textContent?.trim(), width: box.width, height: box.height };
  }).filter(box => box.width > 0 && box.height > 0));
}

for (const language of ["en", "pl"] as const) for (const width of [1440, 390]) {
  test(`housing and money use ${language} at ${width}px`, async ({ page }) => {
    test.setTimeout(JOURNEY_TIMEOUT_MS);
    page.setDefaultTimeout(15_000);
    fs.mkdirSync(EVIDENCE, { recursive: true });
    const word = <T>(en: T, pl: T): T => language === "pl" ? pl : en;
    const prefix = `${language}-${width}`;
    const errors: string[] = [];
    const measurements: Record<string, Awaited<ReturnType<typeof measure>>> = {};
    const overflows: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
    await page.goto("/login");
    await page.getByRole("button", { name: word("English", "Polski"), exact: true }).click();
    await loginViaKeypad(page);
    await page.goto("/?tab=housing");
    const capture = async (name: string, container: Locator) => {
      measurements[name] = await measure(container);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) overflows.push(name);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-${name}.png`), fullPage: false, animations: "disabled" });
    };
    await expect(page.getByRole("heading", { name: word("Finding a home in Valencia", "Szukanie mieszkania w Walencji") })).toBeVisible();
    await page.getByRole("button", { name: word("Add a home", "Dodaj mieszkanie"), exact: true }).click();
    const importer = page.locator(".fixed.inset-0.z-50").filter({ has: page.getByRole("heading", { name: word("Add a home", "Dodaj mieszkanie"), exact: true }) });
    await page.locator("#import-link").fill("https://www.example.com/listing");
    await page.getByRole("button", { name: word("Read the link", "Wczytaj link"), exact: true }).click();
    await expect(page.getByText(word("Use an https link from Idealista, Fotocasa, Habitaclia, Pisos.com or Spotahome.", "Użyj linku https z serwisu Idealista, Fotocasa, Habitaclia, Pisos.com lub Spotahome."))).toBeVisible();
    // This deliberate HTTP rejection is expected; keep real page/runtime errors.
    const expectedRejection = errors.findIndex(error => /400 \(Bad Request\)/.test(error));
    if (expectedRejection >= 0) errors.splice(expectedRejection, 1);
    await capture("import-refused", importer);
    await page.getByRole("button", { name: word("Paste text", "Wklej tekst"), exact: true }).click();
    await page.locator("#import-text").fill("Piso luminoso en Ruzafa, 1350€/mes, 85m2, 2 hab, 1 baño");
    const title = `83 ${prefix} Piso $& {rent} Ruzafa`;
    await page.locator("#import-title").fill(title);
    await capture("import-review", importer);
    await page.getByRole("button", { name: word("Save home", "Zapisz mieszkanie"), exact: true }).click();
    await expect(importer).toBeHidden();
    const row = page.getByRole("row").filter({ hasText: title });
    await row.getByRole("button", { name: word("Schedule a viewing", "Umów oglądanie"), exact: true }).click();
    const viewing = page.locator(".fixed.inset-0.z-50").filter({ has: page.getByRole("heading", { name: word("Schedule a viewing", "Umów oglądanie"), exact: true }) });
    await capture("viewing", viewing);
    await page.getByRole("button", { name: word("Save viewing", "Zapisz oglądanie"), exact: true }).click();
    await expect(viewing).toBeHidden();
    await expect(page.getByRole("region", { name: word("Notifications", "Powiadomienia") })).toContainText(title);
    await page.goto("/?tab=timeline");
    await page.getByRole("button", { name: word("All stages", "Wszystkie etapy"), exact: true }).click();
    const viewingTaskRow = page.getByRole("row").filter({ hasText: word(`[Property viewing] ${title}`, `[Oglądanie mieszkania] ${title}`) });
    await expect(viewingTaskRow).toBeVisible();
    await expect(viewingTaskRow).toContainText(word("Viewing: ", "Oglądanie: ") + title);
    await page.goto("/?tab=housing");
    const dismissNotifications = page.getByRole("button", { name: word("Dismiss notification", "Zamknij powiadomienie"), exact: true });
    while (await dismissNotifications.count()) await dismissNotifications.first().click();
    await row.getByRole("button", { name: word("Write to the landlord", "Napisz do wynajmującego"), exact: true }).click();
    await expect(page.getByRole("textbox", { name: word("Message in Spanish", "Wiadomość po hiszpańsku") })).toHaveAttribute("lang", "es");
    await capture("inquiry", page.locator(".fixed.inset-0.z-50").last());
    await page.keyboard.press("Escape");
    await row.getByRole("button", { name: word("Check a rental contract", "Sprawdź umowę najmu"), exact: true }).click();
    await capture("contract", page.locator(".fixed.inset-0.z-50").last());
    await page.keyboard.press("Escape");
    await row.getByRole("button", { name: word("Documents for the landlord", "Dokumenty dla wynajmującego"), exact: true }).click();
    const dossier = page.getByRole("dialog");
    await dossier.getByRole("button", { name: word("Numbers and documents", "Liczby i dokumenty"), exact: true }).click();
    await capture("landlord-numbers", dossier);
    await page.keyboard.press("Escape");
    await row.getByRole("button", { name: word("Edit", "Edytuj"), exact: true }).click();
    const edit = page.getByRole("dialog");
    await edit.getByLabel(word(/^Rent \(€ a month\)/, /^Czynsz \(€ miesięcznie\)/)).fill("0");
    await edit.getByRole("button", { name: word("Save changes", "Zapisz zmiany"), exact: true }).click();
    await expect(edit.getByText(word("Enter a monthly rent above €0.", "Wpisz czynsz miesięczny większy niż 0 €."))).toBeVisible();
    await edit.getByText(word("Enter a monthly rent above €0.", "Wpisz czynsz miesięczny większy niż 0 €.")).scrollIntoViewIfNeeded();
    await capture("home-invalid", edit);
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: word("Cards", "Karty"), exact: true }).click();
    await capture("homes", page.locator('main'));
    await page.goto("/?tab=runway");
    await page.getByRole("button", { name: word("Tax and ZUS details", "Szczegóły podatku i ZUS"), exact: true }).first().click();
    await capture("finance", page.locator("main"));
    await page.getByTestId("runway-settlement-card").scrollIntoViewIfNeeded();
    await capture("sharing", page.getByTestId("runway-settlement-card"));
    await page.getByRole("button", { name: word("Add an expense", "Dodaj wydatek"), exact: true }).click();
    const expense = page.getByTestId("runway-expense-modal");
    await expense.getByRole("button", { name: word("Save changes", "Zapisz zmiany"), exact: true }).click();
    await expect(expense.getByText(word("Enter a name of at least 2 characters.", "Wpisz nazwę (co najmniej 2 znaki)."))).toBeVisible();
    await capture("expense-invalid", expense);
    await expense.getByLabel(word("Expense name", "Nazwa wydatku"), { exact: true }).fill(`83 ${prefix} Tłumaczenie $&`);
    await expense.getByRole("button", { name: word("Save changes", "Zapisz zmiany"), exact: true }).click();
    await expect(expense).toBeHidden();
    await expect(page.getByText(`83 ${prefix} Tłumaczenie $&`, { exact: true })).toBeVisible();
    await page.goto("/?tab=valencia-landing");
    await expect(page.getByRole("heading", { name: word("Taxes in Spain or Poland", "Podatki w Hiszpanii czy w Polsce") })).toBeVisible();
    const tax = page.getByRole("heading", { name: word("Taxes in Spain or Poland", "Podatki w Hiszpanii czy w Polsce") }).locator("../../..");
    await page.getByRole("heading", { name: word("Taxes in Spain or Poland", "Podatki w Hiszpanii czy w Polsce") }).scrollIntoViewIfNeeded();
    await capture("tax", tax);
    const taxPercentage = page.getByText(word("27.1%", "27,1%"), { exact: true });
    await expect(taxPercentage).toBeVisible();
    await taxPercentage.scrollIntoViewIfNeeded();
    await capture("tax-results", tax);
    fs.writeFileSync(path.join(EVIDENCE, `${prefix}-observations.json`), JSON.stringify({ errors, overflows, measurements }, null, 2));
    expect(errors).toEqual([]);
    expect(overflows).toEqual([]);
    for (const [state, controls] of Object.entries(measurements)) for (const control of controls) {
      expect.soft(control.width, `${state}: ${control.label}`).toBeGreaterThanOrEqual(MIN_TOUCH_PX);
      expect.soft(control.height, `${state}: ${control.label}`).toBeGreaterThanOrEqual(MIN_TOUCH_PX);
    }
  });
}

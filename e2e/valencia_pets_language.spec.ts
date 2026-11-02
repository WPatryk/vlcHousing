import { test, expect, type Locator, type Page } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import fs from "node:fs";
import path from "node:path";

test.use({ serviceWorkers: "block" });
const EVIDENCE = path.resolve(".scratch/plain-language-en-pl/evidence/84/browser");
const MIN_TOUCH_PX = 44;
const JOURNEY_TIMEOUT_MS = 180_000;
const SHORT_IBAN = "ES91 2100";
const DAYS_AFTER_MODELO_06_DEADLINE = "75";

async function measure(page: Page, container: Locator) {
  await expect(container).toBeVisible();
  const controls = await container.locator("button, input, select, textarea, a").evaluateAll(elements => elements.map(element => {
    const input = element as HTMLInputElement;
    const target = input.type === "checkbox" ? input.closest("label") ?? input.labels?.[0] ?? input : element;
    const box = target.getBoundingClientRect();
    return { label: (element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 60), width: Math.round(box.width), height: Math.round(box.height) };
  }).filter(box => box.width > 0 && box.height > 0));
  const small = controls.filter(box => box.width < MIN_TOUCH_PX || box.height < MIN_TOUCH_PX);
  const clipped = await container.locator("button, h2, h3, h4, p, label").evaluateAll(elements => elements
    .filter(element => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1)
    .map(element => element.textContent?.trim()));
  const pageOverflowPx = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(small).toEqual([]);
  expect(clipped).toEqual([]);
  expect(pageOverflowPx).toBeLessThanOrEqual(0);
  return { controls: controls.length, smallestWidth: Math.min(...controls.map(box => box.width)), smallestHeight: Math.min(...controls.map(box => box.height)), clipped: clipped.length, pageOverflowPx };
}

for (const language of ["en", "pl"] as const) {
  for (const width of [1440, 390]) {
    test(`Valencia paperwork, car registration and pet screens use ${language} at ${width}px`, async ({ page }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      const inLanguage = <T>(english: T, polish: T): T => language === "pl" ? polish : english;
      const prefix = `${language}-${width}`;
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      const measurements: Record<string, Awaited<ReturnType<typeof measure>>> = {};
      const capture = async (name: string, container: Locator, isFullPage = false) => {
        measurements[name] = await measure(page, container);
        await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-${name}.png`), fullPage: isFullPage, animations: "disabled" });
      };
      const openDialog = async (button: string, title: string) => {
        await page.getByRole("button", { name: button, exact: true }).click();
        const dialog = page.getByRole("dialog", { name: title, exact: true });
        await expect(dialog).toBeVisible();
        return dialog;
      };
      const closeDialog = async (dialog: Locator) => {
        await dialog.getByRole("button", { name: inLanguage("Close", "Zamknij"), exact: true }).first().click();
        await expect(dialog).toBeHidden();
      };

      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: inLanguage("English", "Polski"), exact: true }).click();
      await loginViaKeypad(page);

      await page.goto("/?tab=valencia-landing");
      await expect(page.getByText(inLanguage("Start with your address registration", "Zacznij od zameldowania"), { exact: true })).toBeVisible();
      await capture("landing", page.locator("main"), true);

      const cita = await openDialog(inLanguage("Appointments and forms", "Wizyty i formularze"), inLanguage("Appointments and forms: padrón and NIE Verde", "Wizyty i formularze: zameldowanie i NIE Verde"));
      await cita.getByRole("button", { name: inLanguage("3. Fee Tasa 790-012", "3. Opłata Tasa 790-012"), exact: true }).click();
      await capture("cita-tasa", cita);
      await closeDialog(cita);

      const sip = await openDialog(inLanguage("SIP health card", "Karta zdrowia SIP"), inLanguage("SIP health card: health centre and family doctor", "Karta zdrowia SIP: przychodnia i lekarz rodzinny"));
      await capture("sip-steps", sip);
      await sip.getByRole("button", { name: inLanguage("Next: health centre and doctor", "Dalej: przychodnia i lekarz"), exact: true }).click();
      await capture("sip-centre", sip);
      await closeDialog(sip);

      const rivia = await openDialog(inLanguage("RIVIA pet register", "Rejestr zwierząt RIVIA"), inLanguage("RIVIA pet register (2 cats)", "Rejestr zwierząt RIVIA (2 koty)"));
      await capture("rivia-deadline", rivia);
      await rivia.getByRole("button", { name: inLanguage("Steps at the vet", "Kroki u weterynarza"), exact: true }).click();
      await capture("rivia-steps", rivia);
      await closeDialog(rivia);

      const sepa = await openDialog(inLanguage("Bank and direct debits", "Bank i polecenia zapłaty"), inLanguage("Spanish bank account and direct debits (SEPA)", "Bank w Hiszpanii i polecenia zapłaty (SEPA)"));
      await sepa.getByLabel(inLanguage("Spanish bank account number (IBAN)", "Numer konta w hiszpańskim banku (IBAN)")).fill(SHORT_IBAN);
      await expect(sepa.getByText(inLanguage("A Spanish IBAN has exactly 24 characters (you entered 8).", "Hiszpański IBAN ma dokładnie 24 znaki (wpisano: 8)."), { exact: true })).toBeVisible();
      await capture("sepa-iban", sepa);
      await sepa.getByRole("button", { name: /^2\. / }).click();
      await capture("sepa-bills", sepa);
      await closeDialog(sepa);

      const dgt = await openDialog(inLanguage("Car registration (DGT)", "Rejestracja auta (DGT)"), inLanguage("Registering the car in Spain (DGT)", "Rejestracja auta w Hiszpanii (DGT)"));
      const firstStep = dgt.getByRole("button", { name: inLanguage("Step 1: mark as done", "Krok 1: oznacz jako zrobiony"), exact: true });
      await firstStep.click();
      await expect(firstStep).toHaveAttribute("aria-pressed", "true");
      await capture("dgt-steps", dgt);
      await dgt.getByRole("button", { name: inLanguage("60-day Modelo 06 deadline", "Termin 60 dni na Modelo 06"), exact: true }).click();
      await dgt.getByRole("slider", { name: inLanguage("Days since padrón registration", "Dni od zameldowania (padrón)") }).fill(DAYS_AFTER_MODELO_06_DEADLINE);
      await expect(dgt.getByText(inLanguage(/^Deadline passed: the registration tax \(IEDMT\) of €2,730\.00 applies$/, /^Termin minął: obowiązuje podatek rejestracyjny \(IEDMT\) w wysokości 2730,00\s€$/))).toBeVisible();
      await capture("dgt-deadline", dgt);
      await dgt.getByRole("button", { name: inLanguage("ITV inspection stations", "Stacje kontroli ITV"), exact: true }).click();
      await capture("dgt-itv", dgt);
      await dgt.getByRole("button", { name: inLanguage("Printable summary (A4)", "Podsumowanie do druku (A4)"), exact: true }).click();
      await expect(dgt.getByText(inLanguage("The printed summary is for Spanish offices. Its headings are in Spanish.", "Wydruk jest dla hiszpańskich urzędów. Nagłówki są po hiszpańsku."), { exact: true })).toBeVisible();
      await capture("dgt-print-tab", dgt);
      await closeDialog(dgt);

      await page.goto("/?tab=road-trip");
      const dgtCard = page.locator("div.rounded-3xl").filter({ has: page.getByRole("heading", { name: inLanguage("Car registration tax: Modelo 06 exemption", "Podatek rejestracyjny auta: zwolnienie Modelo 06"), exact: true }) }).last();
      await dgtCard.getByRole("heading").first().evaluate(heading => heading.scrollIntoView({ block: "center" }));
      await capture("road-trip-dgt-card", dgtCard);
      await dgtCard.getByRole("button", { name: inLanguage("Open car registration steps", "Otwórz kroki rejestracji auta"), exact: true }).click();
      await closeDialog(page.getByRole("dialog", { name: inLanguage("Registering the car in Spain (DGT)", "Rejestracja auta w Hiszpanii (DGT)"), exact: true }));

      await page.goto("/?tab=pet-transit");
      await expect(page.getByRole("heading", { name: inLanguage("Pets: documents, travel and vet care", "Zwierzęta: dokumenty, podróż i weterynarz"), exact: true })).toBeVisible();
      await capture("pets", page.locator("main"), true);
      const addStep = await openDialog(inLanguage("Add step", "Dodaj krok"), inLanguage("Add a pet step", "Dodaj krok dla zwierząt"));
      await expect(addStep.getByLabel(inLanguage("Step name (required)", "Nazwa kroku (wymagana)"))).toBeVisible();
      await capture("pets-add-step", addStep);
      await addStep.getByRole("button", { name: inLanguage("Cancel", "Anuluj"), exact: true }).click();
      await expect(addStep).toBeHidden();
      await page.getByRole("button", { name: new RegExp(`^${inLanguage("Edit", "Edytuj")}: `) }).first().click();
      const editStep = page.getByRole("dialog", { name: new RegExp(`^${inLanguage("Edit step", "Edytuj krok")}: `) });
      await expect(editStep.getByLabel(inLanguage("Step name (required)", "Nazwa kroku (wymagana)"))).toBeVisible();
      await capture("pets-edit-step", editStep);
      await editStep.getByRole("button", { name: inLanguage("Cancel", "Anuluj"), exact: true }).click();
      await expect(editStep).toBeHidden();
      const papers = await openDialog(inLanguage("Pet travel papers (A4)", "Dokumenty podróży zwierząt (A4)"), inLanguage("Pet travel papers for the EU", "Dokumenty podróży zwierzęcia w UE"));
      await capture("pets-travel-papers", papers);
      await closeDialog(papers);

      fs.writeFileSync(path.join(EVIDENCE, `${prefix}-measurements.json`), JSON.stringify(measurements, null, 2));
      expect(errors).toEqual([]);
    });
  }
}

import { test, expect, type Locator, type Page } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import fs from "node:fs";
import path from "node:path";

test.use({ serviceWorkers: "block" });
const EVIDENCE = path.resolve(".scratch/plain-language-en-pl/evidence/85/browser");
const MIN_TOUCH_PX = 44;
const DESKTOP_NAV_BREAKPOINT_PX = 1024;
const JOURNEY_TIMEOUT_MS = 180_000;
const TODOIST_HEADER = "TYPE,CONTENT,DESCRIPTION,PRIORITY,INDENT,RESPONSIBLE,DATE,DATE_LANG,TIMEZONE";

async function inspect(page: Page, container: Locator) {
  await expect(container).toBeVisible();
  const controls = await container.locator("button, input, select, textarea, a").evaluateAll(elements => elements.map(element => {
    const box = element.getBoundingClientRect();
    return { label: (element.getAttribute("aria-label") ?? element.textContent ?? "").trim().slice(0, 60), width: Math.round(box.width), height: Math.round(box.height), right: Math.round(box.right) };
  }).filter(box => box.width > 0 && box.height > 0));
  const viewportWidth = page.viewportSize()!.width;
  return {
    controls: controls.length,
    small: controls.filter(box => box.width < MIN_TOUCH_PX || box.height < MIN_TOUCH_PX),
    offscreen: controls.filter(box => box.right > viewportWidth),
    clipped: await container.locator("button, h2, h3, h4, p, label").evaluateAll(elements => elements
      .filter(element => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1)
      .map(element => element.textContent?.trim())),
    pageOverflowPx: await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth),
  };
}

for (const language of ["en", "pl"] as const) {
  for (const width of [1440, 390]) {
    test(`documents, printing and downloads use ${language} at ${width}px`, async ({ page, request }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      const inLanguage = <T>(english: T, polish: T): T => language === "pl" ? polish : english;
      const prefix = `${language}-${width}`;
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      const measurements: Record<string, Awaited<ReturnType<typeof inspect>>> = {};
      const pages: Record<string, number | undefined> = {};
      const capture = async (name: string, container: Locator, { isClippingKnown = false } = {}) => {
        const result = await inspect(page, container);
        measurements[name] = result;
        await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-${name}.png`), animations: "disabled" });
        expect(result.small).toEqual([]);
        expect(result.offscreen).toEqual([]);
        if (!isClippingKnown) expect(result.clipped).toEqual([]);
        expect(result.pageOverflowPx).toBeLessThanOrEqual(0);
      };
      const printToPdf = async (name: string) => {
        await page.emulateMedia({ media: "print" });
        await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-${name}-print.png`), animations: "disabled" });
        const pdf = await page.pdf({ path: path.join(EVIDENCE, `${prefix}-${name}.pdf`), format: "A4", printBackground: true });
        await page.emulateMedia({ media: "screen" });
        pages[name] = pdf.toString("latin1").match(/\/Type\s*\/Page\b/g)?.length;
        return pages[name];
      };
      const openBinder = async () => {
        if (width < DESKTOP_NAV_BREAKPOINT_PX) await page.getByRole("button", { name: inLanguage("Open all sections", "Otwórz wszystkie sekcje") }).click();
        await page.getByRole("button", { name: inLanguage("Documents", "Dokumenty"), exact: true }).click();
        const binder = page.getByRole("dialog", { name: inLanguage("Documents to print", "Dokumenty do druku"), exact: true });
        await expect(binder).toBeVisible();
        return binder;
      };
      const openPreview = async (binder: Locator, title: string) => {
        const row = binder.getByRole("listitem").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
        await row.getByRole("button", { name: inLanguage("Preview A4", "Podgląd A4"), exact: true }).click();
        const preview = page.getByRole("dialog", { name: inLanguage("Document preview", "Podgląd dokumentu"), exact: true });
        await expect(preview).toBeVisible();
        return preview;
      };
      const closePreview = async (preview: Locator) => {
        await preview.getByRole("button", { name: inLanguage("Close preview", "Zamknij podgląd"), exact: true }).click();
        await expect(preview).toBeHidden();
      };

      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: inLanguage("English", "Polski"), exact: true }).click();
      await loginViaKeypad(page);

      const binder = await openBinder();
      const languageOf = (title: string) => binder.getByRole("listitem").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
      await expect(languageOf(inLanguage("Warsaw flat handover record (protokół zdawczo-odbiorczy)", "Protokół zdawczo-odbiorczy mieszkania w Warszawie")))
        .toContainText(inLanguage("Document language: Polish", "Język dokumentu: polski"));
      await expect(languageOf(inLanguage("Rental contract check (LAU and Ley 12/2023)", "Sprawdzenie umowy najmu (LAU i Ley 12/2023)")))
        .toContainText(inLanguage("Document language: the language you use in the app", "Język dokumentu: język, którego używasz w aplikacji"));
      await expect(languageOf(inLanguage("Solvency summary for the landlord (Seguro de Impago)", "Podsumowanie wypłacalności dla wynajmującego (Seguro de Impago)")))
        .toContainText(inLanguage("Document language: Spanish", "Język dokumentu: hiszpański"));
      await capture("binder-header", binder.locator(":scope > div > div").first());
      await capture("binder-list", binder.getByRole("list"));
      await capture("binder-footer", binder.locator(":scope > div > div").last(), { isClippingKnown: width < DESKTOP_NAV_BREAKPOINT_PX });

      const lau = await openPreview(binder, inLanguage("Rental contract check (LAU and Ley 12/2023)", "Sprawdzenie umowy najmu (LAU i Ley 12/2023)"));
      const sheet = lau.locator(".a4-sheet");
      await expect(sheet).toContainText(inLanguage("Our own check of the contract terms against Spanish rental law. It is not legal advice.", "Nasze własne sprawdzenie warunków umowy według hiszpańskiego prawa najmu. To nie jest porada prawna."));
      await expect(sheet).not.toContainText("Dictamen Jurídico");
      await lau.getByRole("button", { name: inLanguage("Zoom out", "Pomniejsz"), exact: true }).click();
      await lau.getByRole("button", { name: inLanguage("Fit to width", "Dopasuj do szerokości"), exact: true }).click();
      await lau.getByRole("button", { name: inLanguage(/^(Required details filled in|Missing details: \d+)$/, /^(Wymagane dane uzupełnione|Brakujące dane: \d+)$/) }).click();
      await expect(lau.getByText(inLanguage("What to check before you print", "Co sprawdzić przed drukiem"), { exact: true })).toBeVisible();
      await capture("preview-contract-check", lau.locator(":scope > div > div").first());
      await printToPdf("contract-check");
      await closePreview(lau);

      const handover = await openPreview(binder, inLanguage("Warsaw flat handover record (protokół zdawczo-odbiorczy)", "Protokół zdawczo-odbiorczy mieszkania w Warszawie"));
      await expect(handover.locator(".a4-sheet")).toContainText("Kuchnia");
      await expect(handover.locator(".a4-sheet")).not.toContainText("Kitchen");
      await printToPdf("handover");
      await closePreview(handover);
      await page.keyboard.press("Escape");
      await expect(binder).toBeHidden();

      await page.goto("/?tab=road-trip");
      await page.getByRole("button", { name: inLanguage("Emergency information (A4)", "Informacje awaryjne (A4)"), exact: true }).click();
      const emergency = page.getByTestId("emergency-dossier");
      await expect(emergency).toContainText(inLanguage("Emergency information for the trip", "Informacje awaryjne na podróż"));
      await expect(emergency.locator('time[datetime="2026-11-06T15:00:00+01:00"]')).toHaveText(inLanguage("Fri 6 Nov, 15:00", "pt., 6 lis, 15:00"));
      await capture("emergency", page.getByRole("dialog").last());
      await printToPdf("emergency");
      await page.keyboard.press("Escape");

      await page.goto("/?tab=road-trip");
      await page.getByRole("button", { name: inLanguage("Pocket card (A4)", "Karta podręczna (A4)"), exact: true }).click();
      const pocket = page.getByRole("dialog").last();
      await expect(pocket).toContainText(inLanguage("Pocket card for the trip", "Karta podręczna na podróż"));
      await capture("pocket-card", pocket);
      expect(await printToPdf("pocket-card")).toBe(1);
      await page.keyboard.press("Escape");

      const downloads = await page.evaluate(async () => Promise.all(["/api/export/calendar?partner=all", "/api/export/todoist?partner=all"]
        .map(url => fetch(url).then(response => response.text()))));
      const [ics, csv] = downloads;
      expect(ics).toContain(inLanguage("X-WR-CALNAME:🇪🇸 Warsaw → Valencia move: dates and tasks", "X-WR-CALNAME:🇪🇸 Przeprowadzka Warszawa → Walencja: terminy i zadania"));
      expect(ics).toMatch(inLanguage(/^DESCRIPTION:Reminder: \[/m, /^DESCRIPTION:Przypomnienie: \[/m));
      expect(ics).toContain("PRODID:-//Warsaw Valencia Relocation//Housing Command Center//EN");
      for (const code of ["Track: ", "Phase: ", "Status: in_progress", "Status: pending"]) expect(ics).not.toContain(code);
      expect(csv.split("\n")[0]).toBe(TODOIST_HEADER);
      fs.writeFileSync(path.join(EVIDENCE, `${prefix}-calendar.ics`), ics);

      const signedOut = await request.get("/api/export/todoist", { headers: { cookie: `vlc_lang=${language}` } });
      expect(signedOut.status()).toBe(401);
      await expect(signedOut.json()).resolves.toEqual({ error: inLanguage("Sign in to download this file.", "Zaloguj się, aby pobrać ten plik.") });

      fs.writeFileSync(path.join(EVIDENCE, `${prefix}-measurements.json`), JSON.stringify({ measurements, pages }, null, 2));
      expect(errors).toEqual([]);
    });
  }
}

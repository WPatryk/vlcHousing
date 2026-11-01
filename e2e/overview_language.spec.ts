import { test, expect, type Locator } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import fs from "node:fs";
import path from "node:path";

test.use({ serviceWorkers: "block" });
const EVIDENCE = path.resolve(".scratch/plain-language-en-pl/evidence/82/browser-visible-fixes");
const MIN_TOUCH_PX = 44;
const JOURNEY_TIMEOUT_MS = 120_000;

async function controls(container: Locator) {
  const sizes = await container.locator('button, input, select, textarea, a').evaluateAll(elements => elements.map(element => {
    const input = element as HTMLInputElement;
    const target = input.type === "checkbox" ? input.closest("label") ?? input.labels?.[0] ?? input : element;
    const box = target.getBoundingClientRect();
    return { label: element.getAttribute("aria-label") ?? element.textContent?.trim(), width: box.width, height: box.height };
  }).filter(box => box.width > 0 && box.height > 0));
  for (const size of sizes) {
    expect(size.width, size.label).toBeGreaterThanOrEqual(MIN_TOUCH_PX);
    expect(size.height, size.label).toBeGreaterThanOrEqual(MIN_TOUCH_PX);
  }
  const clipped = await container.locator("button, h2, h3, h4, p, label").evaluateAll(elements => elements
    .filter(element => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1)
    .map(element => element.textContent?.trim()));
  expect(clipped).toEqual([]);
  const cutSelects = await container.locator("select").evaluateAll(selects => selects.filter(select => {
    const shownWidth = select.getBoundingClientRect().width;
    select.style.width = "max-content";
    const neededWidth = select.getBoundingClientRect().width;
    select.style.width = "";
    return neededWidth > shownWidth + 1;
  }).map(select => select.getAttribute("aria-label")));
  expect(cutSelects).toEqual([]);
  return sizes;
}

for (const language of ["en", "pl"] as const) {
  for (const width of [1440, 390]) {
    test(`overview, tasks and handover use ${language} at ${width}px`, async ({ page }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      const inLanguage = <T>(english: T, polish: T): T => language === "pl" ? polish : english;
      const prefix = `${language}-${width}`;
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
      await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: inLanguage("English", "Polski"), exact: true }).click();
      await loginViaKeypad(page);
      await page.getByTestId("toggle-readiness-breakdown").click();
      const overview = page.getByTestId("overview-workspace");
      await expect(overview.getByText(inLanguage("Leaving Warsaw", "Wyjazd z Warszawy"), { exact: true }).first()).toBeVisible();
      await expect(overview.locator("span.font-mono").filter({ hasText: inLanguage(/^Available savings: €15,000\.00$/, /^Dostępne oszczędności: 15\s000,00\s€$/) })).toBeVisible();
      const readinessParts = await overview.getByRole("button").filter({ hasText: inLanguage("Share of overall score", "Udział w łącznym wyniku") })
        .evaluateAll(buttons => buttons.map(button => [(button as HTMLElement).innerText, button.textContent ?? ""].map(text => text.replace(/\s+/g, ""))));
      expect(readinessParts).toHaveLength(4);
      for (const [shown, written] of readinessParts) expect(shown).toBe(written);
      const overviewControls = await controls(overview);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-overview.png`), fullPage: true, animations: "disabled" });

      await page.goto("/?tab=timeline");
      const timeline = page.getByTestId("timeline-workspace");
      await timeline.getByRole("button", { name: inLanguage("All stages", "Wszystkie etapy"), exact: true }).click();
      await timeline.getByRole("button", { name: inLanguage("Add a task", "Dodaj zadanie"), exact: true }).click();
      const taskDialog = page.getByTestId("task-dialog");
      const taskControls = await controls(taskDialog);
      await taskDialog.getByRole("textbox", { name: inLanguage("Task title", "Nazwa zadania") }).fill(`82 ${prefix} Call $& Anna / Zadzwoń`);
      await taskDialog.getByRole("combobox", { name: inLanguage("Who will do it?", "Kto się tym zajmie?") }).selectOption("Marlena");
      await taskDialog.getByRole("textbox", { name: inLanguage("Notes", "Notatki") }).fill("Keep my note / Moja notatka");
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-task-form.png`), animations: "disabled" });
      await taskDialog.getByRole("button", { name: inLanguage("Add a task", "Dodaj zadanie"), exact: true }).click();
      await expect(taskDialog).toBeHidden();
      const row = timeline.getByRole("row").filter({ hasText: `82 ${prefix} Call $& Anna / Zadzwoń` });
      await expect(row).toContainText("Marlena");
      await row.getByRole("button", { name: inLanguage(/^Mark as done:/, /^Oznacz jako zrobione:/) }).click();
      await expect(page.getByRole("region", { name: inLanguage("Notifications", "Powiadomienia") })).toContainText(inLanguage("Completed:", "Zrobione:"));
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-completed.png`), animations: "disabled" });
      await page.getByRole("button", { name: inLanguage("Undo", "Cofnij"), exact: true }).click();
      await expect(row.getByRole("button", { name: inLanguage(/^Mark as done:/, /^Oznacz jako zrobione:/) })).toBeVisible();
      await timeline.getByRole("button", { name: inLanguage("Packing", "Pakowanie"), exact: true }).click();
      const moneyTopic = inLanguage("Money and tax", "Pieniądze i podatki");
      await expect(timeline.getByRole("button", { name: moneyTopic, exact: true })).toHaveText(moneyTopic, { useInnerText: true });
      const timelineControls = await controls(timeline);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-timeline-filter.png`), animations: "disabled" });
      await timeline.getByRole("button", { name: inLanguage("Add to your calendar", "Dodaj do kalendarza"), exact: true }).click();
      const calendar = page.getByRole("dialog");
      await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("test refusal")) } }));
      await calendar.getByRole("button", { name: inLanguage("Copy calendar link", "Kopiuj link do kalendarza"), exact: true }).click();
      await expect(calendar.getByRole("alert")).toBeVisible();
      const calendarControls = await controls(calendar);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-calendar-refused.png`), animations: "disabled" });
      await page.keyboard.press("Escape");

      await page.goto("/?tab=warsaw-handover");
      const handover = page.getByTestId("handover-workspace");
      await expect(handover.getByText(inLanguage(/^≈ €[\d,]+\.\d{2} \(4\.30 PLN\/EUR\)$/, /^≈ [\d\s]+,\d{2}\s€ \(4,30 PLN\/EUR\)$/))).toBeVisible();
      await handover.getByRole("textbox", { name: inLanguage("Electricity: Initial reading", "Prąd: Odczyt początkowy"), exact: true }).fill("-1");
      await expect(handover.getByText(inLanguage("Enter an initial reading of zero or more.", "Wpisz odczyt początkowy: liczbę równą zero lub większą."))).toBeVisible();
      const handoverControls = await controls(handover);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-handover-invalid.png`), fullPage: true, animations: "disabled" });
      await handover.getByRole("button", { name: inLanguage("Add an item", "Dodaj przedmiot"), exact: true }).click();
      const itemDialog = page.getByTestId("handover-item-dialog");
      await itemDialog.getByRole("textbox", { name: inLanguage("Item name and brand", "Nazwa i marka przedmiotu") }).fill("My chair / Moje krzesło");
      await itemDialog.getByRole("spinbutton", { name: inLanguage("Quantity", "Liczba sztuk"), exact: true }).fill("0");
      await itemDialog.getByRole("button", { name: inLanguage("Save changes", "Zapisz zmiany"), exact: true }).click();
      await expect(itemDialog.getByText(inLanguage("Enter a whole number of items, at least 1.", "Wpisz całkowitą liczbę sztuk, co najmniej 1."))).toBeVisible();
      const itemControls = await controls(itemDialog);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-item-invalid.png`), animations: "disabled" });
      await page.keyboard.press("Escape");
      await handover.getByRole("textbox", { name: inLanguage("Search names, categories or notes…", "Szukaj nazwy, kategorii lub notatki…") }).fill("no-match-82");
      await expect(handover.getByText(inLanguage("No items match these filters. Clear the filters or add an item.", "Brak pasujących przedmiotów. Wyczyść filtry lub dodaj przedmiot."))).toBeVisible();
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-inventory-empty.png`), animations: "disabled" });
      await handover.getByRole("button", { name: inLanguage("Prepare handover document", "Przygotuj protokół"), exact: true }).click();
      const protocol = page.getByTestId("handover-protocol-dialog");
      await protocol.getByRole("button", { name: inLanguage("People and address", "Osoby i adres"), exact: true }).click();
      const protocolControls = await controls(protocol);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-protocol-preparation.png`), animations: "disabled" });
      await page.keyboard.press("Escape");
      const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      expect(hasOverflow).toBe(false);
      expect(errors).toEqual([]);
      fs.writeFileSync(path.join(EVIDENCE, `${prefix}-observations.json`), JSON.stringify({ language, width, hasOverflow, errors, overviewControls, taskControls, timelineControls, calendarControls, handoverControls, itemControls, protocolControls }, null, 2));
    });
  }
}

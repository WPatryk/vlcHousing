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
    test(`tasks and calendar use ${language} at ${width}px`, async ({ page }) => {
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

      const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
      expect(hasOverflow).toBe(false);
      expect(errors).toEqual([]);
      fs.writeFileSync(path.join(EVIDENCE, `${prefix}-observations.json`), JSON.stringify({ language, width, hasOverflow, errors, taskControls, timelineControls, calendarControls }, null, 2));
    });
  }
}

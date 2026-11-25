import { test, expect, type Locator } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import fs from "node:fs";
import path from "node:path";

test.use({ serviceWorkers: "block" });
const EVIDENCE = path.resolve("test-results/language-evidence/tasks_language");
const MIN_TOUCH_PX = 44;
const JOURNEY_TIMEOUT_MS = 120_000;

const COPY = {
  en: {
    language: "English", add: "Add", task: "Task", addTitle: "Add a task", editTitle: "Edit task", name: "Task", addButton: "Add task", save: "Save",
    added: "Task added.", saved: "Saved.", deleted: "Task deleted.", notifications: "Notifications", monthly: "Every month", date: "Date", repeat: "Repeat",
    open: "Open: ", markDone: "Mark as done: ", markNotDone: "Mark as not done: ", newItem: "New checklist item", addItem: "Add item", itemName: "Checklist item: ",
    tickItem: "Done: ", delete: "Delete task", close: "Close", done: /^Done \(\d+\)$/, firstDate: "30/11", nextDate: "30/12",
    settings: "Settings", calendarExport: "Subscribe to or export the calendar", copyLink: "Copy calendar link",
  },
  pl: {
    language: "Polski", add: "Dodaj", task: "Zadanie", addTitle: "Nowe zadanie", editTitle: "Edytuj zadanie", name: "Zadanie", addButton: "Dodaj zadanie", save: "Zapisz",
    added: "Dodano zadanie.", saved: "Zapisano.", deleted: "Usunięto zadanie.", notifications: "Powiadomienia", monthly: "Co miesiąc", date: "Data", repeat: "Powtarzanie",
    open: "Otwórz: ", markDone: "Oznacz jako zrobione: ", markNotDone: "Oznacz jako niezrobione: ", newItem: "Nowy punkt listy", addItem: "Dodaj punkt", itemName: "Punkt listy: ",
    tickItem: "Zrobione: ", delete: "Usuń zadanie", close: "Zamknij", done: /^Zrobione \(\d+\)$/, firstDate: "30.11", nextDate: "30.12",
    settings: "Ustawienia", calendarExport: "Dodaj kalendarz lub pobierz go do pliku", copyLink: "Kopiuj link do kalendarza",
  },
};

async function controls(container: Locator) {
  const sizes = await container.locator("button, input, select, textarea, a").evaluateAll(elements => elements.map(element => {
    const input = element as HTMLInputElement;
    const target = input.type === "checkbox" || input.type === "radio" ? input.closest("label") ?? input : element;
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
  return sizes;
}

test.describe("shared to-dos on Zadania", () => {
  for (const language of ["en", "pl"] as const) {
    for (const width of [390, 1440]) {
      test(`add, edit, tick, checklist and delete a to-do in ${language} at ${width}px`, async ({ page }) => {
        test.setTimeout(JOURNEY_TIMEOUT_MS);
        fs.mkdirSync(EVIDENCE, { recursive: true });
        const copy = COPY[language];
        const prefix = `${language}-${width}`;
        const title = `Czynsz ${prefix}`;
        const renamed = `Rent $& ${prefix}`;
        const oneOff = `Paczka ${prefix} odebrać z paczkomatu przy Marszałkowskiej i zanieść sąsiadce na trzecie piętro`;
        const errors: string[] = [];
        page.on("pageerror", error => errors.push(error.message));
        page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
        await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
        await page.clock.install({ time: new Date("2026-11-24T10:00:00+01:00") });
        await page.goto("/login");
        await page.getByRole("button", { name: copy.language, exact: true }).click();
        await loginViaKeypad(page, "Marlena");
        await page.goto("/?tab=tasks");
        const toasts = page.getByRole("region", { name: copy.notifications });
        const main = page.locator("main");

        await page.getByRole("button", { name: copy.add, exact: true }).click();
        await page.getByRole("button", { name: copy.task, exact: true }).click();
        const addSheet = page.getByRole("dialog", { name: copy.addTitle });
        const sheetControls = await controls(addSheet);
        await addSheet.getByRole("textbox", { name: copy.name }).fill(title);
        await addSheet.getByRole("radio", { name: "Marlena" }).check();
        await addSheet.getByLabel(copy.date).fill("2026-11-30");
        await addSheet.getByRole("combobox", { name: copy.repeat }).selectOption({ label: copy.monthly });
        await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-task-form.png`), animations: "disabled" });
        await addSheet.getByRole("button", { name: copy.addButton, exact: true }).click();
        await expect(toasts).toContainText(copy.added);
        await expect(addSheet).toBeHidden();
        await expect(main.getByRole("button", { name: copy.open + title })).toContainText(`Marlena · ${copy.firstDate} · ${copy.monthly}`);

        await main.getByRole("button", { name: copy.open + title }).click();
        const editSheet = page.getByRole("dialog", { name: copy.editTitle });
        await editSheet.getByRole("textbox", { name: copy.newItem }).fill("Przelew");
        await editSheet.getByRole("button", { name: copy.addItem, exact: true }).click();
        const itemName = editSheet.getByRole("textbox", { name: copy.itemName + "Przelew", exact: true });
        await itemName.fill("Przelew bankowy");
        await itemName.press("Tab");
        await editSheet.getByRole("checkbox", { name: copy.tickItem + "Przelew bankowy" }).click();
        await expect(editSheet.getByRole("checkbox", { name: copy.tickItem + "Przelew bankowy" })).toBeChecked();
        await editSheet.getByRole("textbox", { name: copy.name }).fill(renamed);
        await editSheet.getByRole("button", { name: copy.save, exact: true }).click();
        await expect(toasts).toContainText(copy.saved);
        await expect(editSheet).toBeHidden();
        const card = main.getByRole("listitem").filter({ has: page.getByRole("button", { name: copy.open + renamed }) });
        await expect(card).toContainText("1/1");

        await card.getByRole("checkbox", { name: copy.markDone + renamed }).click();
        await expect(card).toContainText(`Marlena · ${copy.nextDate} · ${copy.monthly} · 0/1`);
        await expect(card.getByRole("checkbox", { name: copy.markDone + renamed })).not.toBeChecked();

        await page.getByRole("button", { name: copy.add, exact: true }).click();
        await page.getByRole("button", { name: copy.task, exact: true }).click();
        await addSheet.getByRole("textbox", { name: copy.name }).fill(oneOff);
        await addSheet.getByRole("button", { name: copy.addButton, exact: true }).click();
        await expect(addSheet).toBeHidden();
        await main.getByRole("checkbox", { name: copy.markDone + oneOff }).click();
        const doneList = main.locator("details").filter({ has: page.locator("summary", { hasText: copy.done }) });
        await doneList.locator("summary").click();
        await doneList.getByRole("checkbox", { name: copy.markNotDone + oneOff }).click();
        await expect(doneList.getByRole("checkbox", { name: copy.markNotDone + oneOff })).toHaveCount(0);
        await expect(main.getByRole("checkbox", { name: copy.markDone + oneOff })).toBeVisible();
        const listControls = await controls(main);
        const hasOverflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth);
        expect(hasOverflow).toBe(false);
        await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-tasks.png`), animations: "disabled" });

        for (const name of [renamed, oneOff]) {
          await main.getByRole("button", { name: copy.open + name }).click();
          page.once("dialog", dialog => dialog.accept());
          await editSheet.getByRole("button", { name: copy.delete, exact: true }).click();
          await expect(toasts).toContainText(copy.deleted);
          await expect(main.getByRole("button", { name: copy.open + name })).toHaveCount(0);
        }

        await page.goto("/?tab=settings");
        await page.getByRole("button", { name: copy.calendarExport, exact: true }).click();
        const calendar = page.getByRole("dialog");
        await page.evaluate(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: () => Promise.reject(new Error("test refusal")) } }));
        await calendar.getByRole("button", { name: copy.copyLink, exact: true }).click();
        await expect(calendar.getByRole("alert")).toBeVisible();
        const calendarControls = await controls(calendar);
        await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-calendar-refused.png`), animations: "disabled" });

        expect(errors).toEqual([]);
        fs.writeFileSync(path.join(EVIDENCE, `${prefix}-observations.json`), JSON.stringify({ language, width, hasOverflow, errors, sheetControls, listControls, calendarControls }, null, 2));
      });
    }
  }
});

const EVENT_COPY = {
  en: { language: "English", add: "Add", event: "Event", addTitle: "New event", editTitle: "Edit event", name: "Event", time: "Time (optional)", addButton: "Add event", save: "Save",
    added: "Event added.", saved: "Saved.", deleted: "Event deleted.", notifications: "Notifications", delete: "Delete event", day: "Thu 26/11" },
  pl: { language: "Polski", add: "Dodaj", event: "Wydarzenie", addTitle: "Nowe wydarzenie", editTitle: "Edytuj wydarzenie", name: "Wydarzenie", time: "Godzina (opcjonalnie)", addButton: "Dodaj wydarzenie", save: "Zapisz",
    added: "Dodano wydarzenie.", saved: "Zapisano.", deleted: "Usunięto wydarzenie.", notifications: "Powiadomienia", delete: "Usuń wydarzenie", day: "czw. 26.11" },
};

test.describe("events on Kalendarz", () => {
  for (const language of ["en", "pl"] as const) {
    test(`add, edit and delete an event on the phone and see it in the month grid in ${language}`, async ({ page }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      const copy = EVENT_COPY[language];
      const title = `Weterynarz ${language}`;
      const renamed = `Vet ${language}`;
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      await page.setViewportSize({ width: 390, height: 844 });
      await page.clock.install({ time: new Date("2026-11-24T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: copy.language, exact: true }).click();
      await loginViaKeypad(page, "Patryk");
      await page.goto("/?tab=tasks");
      const toasts = page.getByRole("region", { name: copy.notifications });
      const main = page.locator("main");

      await page.getByRole("button", { name: copy.add, exact: true }).click();
      await page.getByRole("button", { name: copy.event, exact: true }).click();
      const addSheet = page.getByRole("dialog", { name: copy.addTitle });
      await addSheet.getByRole("textbox", { name: copy.name }).fill(title);
      await addSheet.getByLabel(copy.time).fill("18:30");
      await addSheet.locator("input[name=date]").fill("2026-11-26");
      await addSheet.getByRole("button", { name: copy.addButton, exact: true }).click();
      await expect(toasts).toContainText(copy.added);
      await expect(addSheet).toBeHidden();
      await expect(page).toHaveURL(/tab=calendar/);
      const day = main.getByRole("region", { name: copy.day });
      await expect(day.getByRole("button", { name: title })).toHaveText(`18:30 ${title}`);

      await day.getByRole("button", { name: title }).click();
      const editSheet = page.getByRole("dialog", { name: copy.editTitle });
      await editSheet.getByRole("textbox", { name: copy.name }).fill(renamed);
      await editSheet.getByRole("button", { name: copy.save, exact: true }).click();
      await expect(toasts).toContainText(copy.saved);
      await expect(day.getByRole("button", { name: renamed })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      await page.screenshot({ path: path.join(EVIDENCE, `${language}-390-calendar.png`), animations: "disabled" });

      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(main.locator(".calendar-grid").getByRole("region", { name: copy.day }).getByRole("button", { name: renamed })).toBeVisible();
      await page.screenshot({ path: path.join(EVIDENCE, `${language}-1440-calendar.png`), animations: "disabled" });
      await page.setViewportSize({ width: 390, height: 844 });

      await day.getByRole("button", { name: renamed }).click();
      page.once("dialog", dialog => dialog.accept());
      await editSheet.getByRole("button", { name: copy.delete, exact: true }).click();
      await expect(toasts).toContainText(copy.deleted);
      await expect(main.getByRole("button", { name: renamed })).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});

import { test, expect, type Locator } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import fs from "node:fs";
import path from "node:path";

test.use({ serviceWorkers: "block" });
const EVIDENCE = path.resolve("test-results/language-evidence/ideas_language");
const MIN_TOUCH_PX = 44;
const JOURNEY_TIMEOUT_MS = 120_000;
const PLACE_LINK = "https://maps.app.goo.gl/MercadoDeRuzafaValenciaPlazaDelBarondeCortes12345";

const COPY = {
  en: {
    language: "English", add: "Add", idea: "Idea, restaurant or film", addTitle: "New idea", editTitle: "Edit idea", name: "Idea", type: "Type", market: "Market",
    sport: "Sport", all: "All", timing: "When / how often", place: "Place or map link", addButton: "Add idea", added: "Idea added.", notifications: "Notifications",
    open: "Edit: ", been: "We went: ", restore: "Restore: ", movedToDone: "Moved to Done.", restored: "Restored.", done: /^Done \(\d+\)$/, doneOn: "We went 01/11",
    delete: "Delete idea", deleted: "Idea deleted.", heading: "What’s on?", from: "From: Marlena",
  },
  pl: {
    language: "Polski", add: "Dodaj", idea: "Pomysł, restauracja lub film", addTitle: "Nowy pomysł", editTitle: "Edytuj pomysł", name: "Pomysł", type: "Rodzaj", market: "Targ",
    sport: "Ruch", all: "Wszystkie", timing: "Kiedy / jak często", place: "Miejsce lub link do mapy", addButton: "Dodaj pomysł", added: "Dodano pomysł.", notifications: "Powiadomienia",
    open: "Edytuj: ", been: "Byliśmy: ", restore: "Przywróć: ", movedToDone: "Przeniesiono do Zrobionych.", restored: "Przywrócono.", done: /^Zrobione \(\d+\)$/, doneOn: "Byliśmy 01.11",
    delete: "Usuń pomysł", deleted: "Usunięto pomysł.", heading: "Co robimy?", from: "Od: Marlena",
  },
};

const PLAN_COPY = {
  en: {
    language: "English", add: "Add", idea: "Idea, restaurant or film", addTitle: "New idea", editTitle: "Edit idea", name: "Idea", addButton: "Add idea", added: "Idea added.",
    notifications: "Notifications", plan: "Plan: ", planForm: "Plan", day: "Day", time: "Start time (optional)", planButton: "Plan", planned: "Planned.", move: "Move",
    unplan: "Unplan", unplanned: "Taken off the calendar.", plannedOn: "Planned for Fri 27 Nov 18:00", calendarDay: "Fri 27/11", delete: "Delete idea",
  },
  pl: {
    language: "Polski", add: "Dodaj", idea: "Pomysł, restauracja lub film", addTitle: "Nowy pomysł", editTitle: "Edytuj pomysł", name: "Pomysł", addButton: "Dodaj pomysł", added: "Dodano pomysł.",
    notifications: "Powiadomienia", plan: "Zaplanuj: ", planForm: "Zaplanuj", day: "Dzień", time: "Godzina (opcjonalnie)", planButton: "Zaplanuj", planned: "Zaplanowano.", move: "Przesuń",
    unplan: "Odplanuj", unplanned: "Zdjęto z kalendarza.", plannedOn: "Zaplanowane na pt., 27 lis 18:00", calendarDay: "pt. 27.11", delete: "Usuń pomysł",
  },
};

async function expectTouchTargets(container: Locator) {
  const sizes = await container.locator("button, input, select, textarea, a").evaluateAll(elements => elements.map(element => {
    const input = element as HTMLInputElement;
    const target = input.type === "radio" ? input.closest("label") ?? input : element;
    const box = target.getBoundingClientRect();
    return { label: element.getAttribute("aria-label") ?? element.textContent?.trim(), width: box.width, height: box.height };
  }).filter(box => box.width > 0 && box.height > 0));
  for (const size of sizes) {
    expect(size.width, size.label).toBeGreaterThanOrEqual(MIN_TOUCH_PX);
    expect(size.height, size.label).toBeGreaterThanOrEqual(MIN_TOUCH_PX);
  }
}

test.describe("shared ideas on Co robimy?", () => {
  for (const language of ["en", "pl"] as const) {
    test(`add an idea from another screen, filter it, mark it done and restore it in ${language}`, async ({ page }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      const copy = COPY[language];
      const title = `Targ w Ruzafie ${language} w sobotę rano po kawie i churros z czekoladą na Plaza del Barón de Cortés`;
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.clock.install({ time: new Date("2026-11-24T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: copy.language, exact: true }).click();
      await loginViaKeypad(page, "Marlena");
      await page.goto("/?tab=shopping");
      const toasts = page.getByRole("region", { name: copy.notifications });
      const main = page.locator("main");

      await page.getByRole("button", { name: copy.add, exact: true }).click();
      await page.getByRole("button", { name: copy.idea, exact: true }).click();
      const addSheet = page.getByRole("dialog", { name: copy.addTitle });
      await expectTouchTargets(addSheet);
      await addSheet.getByRole("textbox", { name: copy.name }).fill(title);
      await addSheet.getByRole("combobox", { name: copy.type }).selectOption({ label: copy.market });
      await addSheet.getByRole("textbox", { name: copy.timing }).fill("co sobotę");
      await addSheet.getByRole("textbox", { name: copy.place }).fill(PLACE_LINK);
      await addSheet.getByRole("button", { name: copy.addButton, exact: true }).click();
      await expect(toasts).toContainText(copy.added);
      await expect(addSheet).toBeHidden();
      await expect(page).toHaveURL(/tab=ideas/);
      await expect(main.getByRole("heading", { level: 1 })).toHaveText(copy.heading);

      const card = main.getByRole("listitem").filter({ has: page.getByRole("button", { name: copy.open + title }) });
      await expect(card).toContainText(copy.from);
      await expect(card.getByRole("link", { name: PLACE_LINK })).toHaveAttribute("href", PLACE_LINK);
      const filter = main.getByRole("group", { name: copy.type });
      await filter.getByRole("button", { name: copy.sport, exact: true }).click();
      await expect(card).toHaveCount(0);
      await filter.getByRole("button", { name: copy.market, exact: true }).click();
      await expect(card).toBeVisible();
      await filter.getByRole("button", { name: copy.all, exact: true }).click();
      await expectTouchTargets(main);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      await page.screenshot({ path: path.join(EVIDENCE, `${language}-390-ideas.png`), animations: "disabled", fullPage: true });

      await card.getByRole("button", { name: copy.been + title }).click();
      await expect(toasts).toContainText(copy.movedToDone);
      await expect(card).toHaveCount(0);
      const doneList = main.locator("details").filter({ has: page.locator("summary", { hasText: copy.done }) });
      await doneList.locator("summary").click();
      const doneRow = doneList.getByRole("listitem").filter({ hasText: title });
      await expect(doneRow).toContainText(copy.doneOn);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      await page.screenshot({ path: path.join(EVIDENCE, `${language}-390-ideas-done.png`), animations: "disabled", fullPage: true });
      await page.setViewportSize({ width: 1440, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      await page.screenshot({ path: path.join(EVIDENCE, `${language}-1440-ideas-done.png`), animations: "disabled", fullPage: true });
      await page.setViewportSize({ width: 390, height: 844 });

      await doneRow.getByRole("button", { name: copy.restore + title }).click();
      await expect(toasts).toContainText(copy.restored);
      await expect(card).toBeVisible();

      await card.getByRole("button", { name: copy.open + title }).click();
      const editSheet = page.getByRole("dialog", { name: copy.editTitle });
      page.once("dialog", dialog => dialog.accept());
      await editSheet.getByRole("button", { name: copy.delete, exact: true }).click();
      await expect(toasts).toContainText(copy.deleted);
      await expect(card).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }

  for (const language of ["en", "pl"] as const) {
    test(`plan an idea, find it in Kalendarz and the feed, open it from there and unplan it in ${language}`, async ({ page }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      const copy = PLAN_COPY[language];
      const title = `Oceanogràfic ${language}`;
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      await page.setViewportSize({ width: 390, height: 844 });
      await page.clock.install({ time: new Date("2026-11-24T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: copy.language, exact: true }).click();
      await loginViaKeypad(page, "Patryk");
      await page.goto("/?tab=ideas");
      const toasts = page.getByRole("region", { name: copy.notifications });
      const main = page.locator("main");
      const feed = async () => (await page.request.get("/api/export/calendar")).text();

      await page.getByRole("button", { name: copy.add, exact: true }).click();
      await page.getByRole("button", { name: copy.idea, exact: true }).click();
      const addSheet = page.getByRole("dialog", { name: copy.addTitle });
      await addSheet.getByRole("textbox", { name: copy.name }).fill(title);
      await addSheet.getByRole("button", { name: copy.addButton, exact: true }).click();
      await expect(toasts).toContainText(copy.added);

      const card = main.getByRole("listitem").filter({ has: page.getByRole("button", { name: copy.plan + title }) });
      await card.getByRole("button", { name: copy.plan + title }).click();
      const sheet = page.getByRole("dialog", { name: copy.editTitle });
      const planForm = sheet.getByRole("form", { name: copy.planForm });
      await expectTouchTargets(planForm);
      await page.screenshot({ path: path.join(EVIDENCE, `${language}-390-idea-plan-sheet.png`), animations: "disabled" });
      await planForm.getByLabel(copy.day).fill("2026-11-26");
      await planForm.getByRole("button", { name: copy.planButton, exact: true }).click();
      await expect(toasts).toContainText(copy.planned);
      await expect(sheet).toBeHidden();

      await card.getByRole("button", { name: copy.plan + title }).click();
      await planForm.getByLabel(copy.day).fill("2026-11-27");
      await planForm.getByLabel(copy.time).fill("18:00");
      await planForm.getByRole("button", { name: copy.move, exact: true }).click();
      await expect(sheet).toBeHidden();
      await expect(card).toContainText(copy.plannedOn);
      expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
      await page.screenshot({ path: path.join(EVIDENCE, `${language}-390-ideas-planned.png`), animations: "disabled", fullPage: true });

      const ics = await feed();
      expect(ics).toMatch(/UID:idea-\d+-2026-11-27@casita\r\nDTSTAMP:\d{8}T\d{6}Z\r\nDTSTART;TZID=Europe\/Madrid:20261127T180000\r\nDURATION:PT1H\r\nSUMMARY:\[Razem\] Oceanogràfic/);
      expect(ics).not.toMatch(/UID:idea-\d+-2026-11-26@casita/);

      await page.goto("/?tab=calendar");
      const day = main.locator(".calendar-agenda").getByRole("region", { name: copy.calendarDay });
      await expect(day.getByRole("button", { name: title })).toHaveText(`18:00 ${title}`);
      await main.getByRole("button", { name: "Marlena", exact: true }).click();
      await expect(day.getByRole("button", { name: title })).toBeVisible();
      await page.setViewportSize({ width: 1440, height: 900 });
      await expect(main.locator(".calendar-grid").getByRole("region", { name: copy.calendarDay }).getByRole("button", { name: title })).toBeVisible();
      await page.screenshot({ path: path.join(EVIDENCE, `${language}-1440-calendar-idea.png`), animations: "disabled" });
      await page.setViewportSize({ width: 390, height: 844 });

      await day.getByRole("button", { name: title }).click();
      await expect(page).toHaveURL(/tab=ideas/);
      await expect(sheet.getByRole("textbox", { name: copy.name })).toHaveValue(title);
      await planForm.getByRole("button", { name: copy.unplan, exact: true }).click();
      await expect(toasts).toContainText(copy.unplanned);
      await expect(card).not.toContainText(copy.plannedOn);
      expect(await feed()).not.toContain(`] ${title}`);

      await card.getByRole("button", { name: copy.plan + title }).click();
      page.once("dialog", dialog => dialog.accept());
      await sheet.getByRole("button", { name: copy.delete, exact: true }).click();
      await expect(card).toHaveCount(0);
      expect(errors).toEqual([]);
    });
  }
});

const LIST_COPY = {
  restaurants: {
    en: {
      language: "English", kind: "Restaurant", addTitle: "New restaurant", editTitle: "Edit restaurant", name: "Restaurant", addButton: "Add restaurant", added: "Restaurant added.",
      view: "Restaurants", been: "We went: ", movedToDone: "Moved to Been there.", done: /^Been there \(\d+\)$/, doneOn: "We went 01/11", delete: "Delete restaurant",
      deleted: "Restaurant deleted.", wanted: "Who wants to go: Both", eyebrow: "paella · €€",
    },
    pl: {
      language: "Polski", kind: "Restauracja", addTitle: "Nowa restauracja", editTitle: "Edytuj restaurację", name: "Restauracja", addButton: "Dodaj restaurację", added: "Dodano restaurację.",
      view: "Restauracje", been: "Byliśmy: ", movedToDone: "Przeniesiono do Odwiedzonych.", done: /^Odwiedzone \(\d+\)$/, doneOn: "Byliśmy 01.11", delete: "Usuń restaurację",
      deleted: "Usunięto restaurację.", wanted: "Kto chce iść: Razem", eyebrow: "paella · €€",
    },
  },
  films: {
    en: {
      language: "English", kind: "Film", addTitle: "New film", editTitle: "Edit film", name: "Title", addButton: "Add film", added: "Film added.",
      view: "Films", been: "Watched: ", movedToDone: "Moved to Watched.", done: /^Watched \(\d+\)$/, doneOn: "Watched 01/11", delete: "Delete film",
      deleted: "Film deleted.", wanted: "Who wants to see it: Marlena", eyebrow: "VOD · Filmin",
    },
    pl: {
      language: "Polski", kind: "Film", addTitle: "Nowy film", editTitle: "Edytuj film", name: "Tytuł", addButton: "Dodaj film", added: "Dodano film.",
      view: "Filmy", been: "Obejrzane: ", movedToDone: "Przeniesiono do Obejrzanych.", done: /^Obejrzane \(\d+\)$/, doneOn: "Obejrzane 01.11", delete: "Usuń film",
      deleted: "Usunięto film.", wanted: "Kto chce obejrzeć: Marlena", eyebrow: "VOD · Filmin",
    },
  },
};

const SHARED_COPY = {
  en: { add: "Add", idea: "Idea, restaurant or film", newIdea: "New idea", kinds: "What are you adding?", views: "What’s on? view", notifications: "Notifications", open: "Edit: ", restore: "Restore: ", restored: "Restored." },
  pl: { add: "Dodaj", idea: "Pomysł, restauracja lub film", newIdea: "Nowy pomysł", kinds: "Co dodajesz?", views: "Widok Co robimy?", notifications: "Powiadomienia", open: "Edytuj: ", restore: "Przywróć: ", restored: "Przywrócono." },
};

const FIELD_COPY = {
  en: { cuisine: "Cuisine", area: "Area", price: "Price", vod: "VOD", service: "VOD service (optional)" },
  pl: { cuisine: "Kuchnia", area: "Okolica", price: "Cena", vod: "VOD", service: "Serwis VOD (opcjonalnie)" },
};

test.describe("restaurants and films on Co robimy?", () => {
  for (const list of ["restaurants", "films"] as const) {
    for (const language of ["en", "pl"] as const) {
      test(`add to ${list} through +, mark it done, restore it and delete it in ${language}`, async ({ page }) => {
        test.setTimeout(JOURNEY_TIMEOUT_MS);
        fs.mkdirSync(EVIDENCE, { recursive: true });
        const copy = LIST_COPY[list][language];
        const shared = SHARED_COPY[language];
        const fields = FIELD_COPY[language];
        const title = list === "restaurants" ? `Casa Carmela ${language}` : `Dune część druga ${language}`;
        const errors: string[] = [];
        page.on("pageerror", error => errors.push(error.message));
        page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
        await page.setViewportSize({ width: 390, height: 844 });
        await page.clock.install({ time: new Date("2026-11-24T10:00:00+01:00") });
        await page.goto("/login");
        await page.getByRole("button", { name: copy.language, exact: true }).click();
        await loginViaKeypad(page, "Patryk");
        await page.goto("/?tab=shopping");
        const toasts = page.getByRole("region", { name: shared.notifications });
        const main = page.locator("main");

        await page.getByRole("button", { name: shared.add, exact: true }).click();
        await page.getByRole("button", { name: shared.idea, exact: true }).click();
        await expect(page.getByRole("dialog", { name: shared.newIdea })).toBeVisible();
        await page.getByRole("group", { name: shared.kinds }).getByRole("button", { name: copy.kind, exact: true }).click();
        const addSheet = page.getByRole("dialog", { name: copy.addTitle });
        await expectTouchTargets(addSheet);
        await addSheet.getByRole("textbox", { name: copy.name }).fill(title);
        if (list === "restaurants") {
          await addSheet.getByRole("textbox", { name: fields.cuisine }).fill("paella");
          await addSheet.getByRole("textbox", { name: fields.area }).fill("Malvarrosa");
          await addSheet.getByRole("combobox", { name: fields.price }).selectOption({ label: "€€" });
        } else {
          await addSheet.getByRole("radio", { name: fields.vod, exact: true }).check();
          await addSheet.getByRole("textbox", { name: fields.service }).fill("Filmin");
          await addSheet.getByRole("radio", { name: "Marlena", exact: true }).check();
        }
        await page.screenshot({ path: path.join(EVIDENCE, `${language}-390-${list}-sheet.png`), animations: "disabled" });
        await addSheet.getByRole("button", { name: copy.addButton, exact: true }).click();
        await expect(toasts).toContainText(copy.added);
        await expect(addSheet).toBeHidden();
        await expect(page).toHaveURL(/tab=ideas/);
        await expect(main.getByRole("group", { name: shared.views }).getByRole("button", { name: copy.view, exact: true })).toHaveAttribute("aria-current", "page");

        const card = main.getByRole("listitem").filter({ has: page.getByRole("button", { name: shared.open + title }) });
        await expect(card).toContainText(copy.eyebrow);
        await expect(card).toContainText(copy.wanted);
        if (list === "restaurants") {
          await expect(card.getByRole("link", { name: "Malvarrosa" })).toHaveAttribute("href", `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title}, Malvarrosa`)}`);
        }
        await expectTouchTargets(main);
        expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
        await page.screenshot({ path: path.join(EVIDENCE, `${language}-390-${list}.png`), animations: "disabled", fullPage: true });

        await card.getByRole("button", { name: copy.been + title }).click();
        await expect(toasts).toContainText(copy.movedToDone);
        await expect(card).toHaveCount(0);
        const doneList = main.locator("details").filter({ has: page.locator("summary", { hasText: copy.done }) });
        await doneList.locator("summary").click();
        const doneRow = doneList.getByRole("listitem").filter({ hasText: title });
        await expect(doneRow).toContainText(copy.doneOn);
        await page.setViewportSize({ width: 1440, height: 900 });
        expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
        await page.screenshot({ path: path.join(EVIDENCE, `${language}-1440-${list}-done.png`), animations: "disabled", fullPage: true });
        await page.setViewportSize({ width: 390, height: 844 });

        await doneRow.getByRole("button", { name: shared.restore + title }).click();
        await expect(toasts).toContainText(shared.restored);
        await expect(card).toBeVisible();

        await card.getByRole("button", { name: shared.open + title }).click();
        const editSheet = page.getByRole("dialog", { name: copy.editTitle });
        await expect(editSheet.getByRole("textbox", { name: copy.name })).toHaveValue(title);
        await expect(editSheet.getByRole("group", { name: shared.kinds })).toHaveCount(0);
        page.once("dialog", dialog => dialog.accept());
        await editSheet.getByRole("button", { name: copy.delete, exact: true }).click();
        await expect(toasts).toContainText(copy.deleted);
        await expect(card).toHaveCount(0);
        expect(errors).toEqual([]);
      });
    }
  }
});

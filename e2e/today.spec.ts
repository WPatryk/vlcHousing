import { test, expect, type Page } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

test.use({ serviceWorkers: "block" });
const JOURNEY_TIMEOUT_MS = 180_000;
/** Same as e2e/server.ts, so the browser and the server agree on which day is "today". */
const SERVER_NOW = new Date("2026-11-01T10:00:00+01:00");
/** A retry runs against the same database, so each attempt adds its own names. */
const ATTEMPT = Date.now().toString(36);
const EVENT = `Dentysta Dziś e2e ${ATTEMPT}`;
const GROCERY = `Chleb Dziś e2e ${ATTEMPT}`;

const COPY = {
  pl: {
    language: "Polski", today: "Dziś", week: "Najbliższe 7 dni", budget: "Budżet", settle: "Rozliczenie", shopping: "Lista zakupów",
    balance: "Saldo", openBudget: "Otwórz budżet miesiąca", openSettle: "Otwórz rozliczenie", openShopping: "Otwórz listę zakupów",
    moveDown: "Przesuń w dół: ",
    dayNote: "Dzień 1 z 30 · Dni do końca, z dzisiejszym: 30", settleText: "Marlena oddaje Patrykowi 23,26 € ≈ 100,00 zł", shoppingText: /^Do kupienia: \d+ · Kupione dziś: \d+$/,
    orderAfterMove: ["budget", "week", "settle", "shopping", "next"],
  },
  en: {
    language: "English", today: "Today", week: "Next 7 days", budget: "Budget", settle: "Settling up", shopping: "Shopping list",
    balance: "Balance", openBudget: "Open the monthly budget", openSettle: "Open settling up", openShopping: "Open the shopping list",
    moveDown: "Move down: ",
    dayNote: "Day 1 of 30 · Days left, including today: 30", settleText: "Marlena owes Patryk €23.26 ≈ PLN 100.00", shoppingText: /^To buy: \d+ · Bought today: \d+$/,
    orderAfterMove: ["budget", "week", "settle", "shopping", "next"],
  },
};

async function addExpense(page: Page, { amount, isPersonal }: { amount: string; isPersonal: boolean }) {
  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  await page.getByRole("button", { name: "Wydatek", exact: true }).click();
  const sheet = page.getByRole("dialog", { name: "Dodaj wydatek" });
  await sheet.getByRole("textbox", { name: "Kwota" }).fill(amount);
  await sheet.getByRole("button", { name: "Kawa i herbata", exact: true }).click();
  await sheet.getByLabel("Data").fill("2026-11-01");
  if (isPersonal) await sheet.getByRole("radio", { name: "Patryk" }).check();
  await sheet.getByRole("button", { name: "Zapisz wydatek", exact: true }).click();
  await expect(sheet).toBeHidden();
}

/** Settles the balance other journeys left behind, then adds a known payback, so the balance shown is the same in every run. */
async function setKnownBalance(page: Page) {
  await page.goto("/?tab=money&view=settle");
  const form = page.getByRole("form", { name: "Dodaj zwrot" });
  const total = page.getByRole("region", { name: "Saldo" }).locator(".settle-total");
  await expect(form).toBeVisible();
  const settleAll = form.getByRole("button", { name: "Wyrównaj" });
  if (await settleAll.isVisible()) {
    await settleAll.click();
    await form.getByRole("button", { name: "Zapisz zwrot" }).click();
  }
  await expect(total).toHaveText("Jesteście rozliczeni.");
  await form.getByRole("radio", { name: "Patryk" }).check();
  await form.getByRole("combobox", { name: "Waluta" }).selectOption("PLN");
  await form.getByRole("textbox", { name: "Kwota" }).fill("100");
  await form.getByRole("button", { name: "Zapisz zwrot" }).click();
  await expect(total).not.toHaveText("Jesteście rozliczeni.");
}

async function seed(page: Page) {
  await page.goto("/?tab=money");
  await expect(page.getByRole("heading", { level: 1, name: "Budżet miesiąca" })).toBeVisible();
  await addExpense(page, { amount: "45,50", isPersonal: false });
  await addExpense(page, { amount: "40", isPersonal: true });
  await setKnownBalance(page);

  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  await page.getByRole("button", { name: "Do listy zakupów" }).click();
  const grocery = page.getByRole("dialog", { name: "Dodaj do listy zakupów" });
  await grocery.getByRole("textbox", { name: "Nazwa" }).fill(GROCERY);
  await grocery.getByRole("button", { name: "Dodaj do listy" }).click();
  await expect(grocery).toBeHidden();

  await page.getByRole("button", { name: "Dodaj", exact: true }).click();
  await page.getByRole("button", { name: "Wydarzenie", exact: true }).click();
  const event = page.getByRole("dialog", { name: "Nowe wydarzenie" });
  await event.getByRole("textbox", { name: "Wydarzenie" }).fill(EVENT);
  await event.getByLabel("Godzina (opcjonalnie)").fill("18:30");
  await event.locator("input[name=date]").fill("2026-11-03");
  await event.getByRole("button", { name: "Dodaj wydarzenie", exact: true }).click();
  await expect(event).toBeHidden();
}

async function login(page: Page, language: "pl" | "en") {
  await page.context().clearCookies();
  await page.goto("/login");
  await page.getByRole("button", { name: COPY[language].language, exact: true }).click();
  await loginViaKeypad(page, "Patryk");
}

test("Today shows the same budget, settle-up and shopping figures as their sections, the week's event and a block order that survives a reload, in Polish and English", async ({ page }) => {
  test.setTimeout(JOURNEY_TIMEOUT_MS);
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.clock.install({ time: SERVER_NOW });
  await login(page, "pl");
  await seed(page);

  for (const language of ["pl", "en"] as const) {
    const copy = COPY[language];
    await login(page, language);
    await page.goto("/");
    await expect(page.locator("article[data-block=shopping] p.meter-note")).toBeVisible();
    await expect(page.getByRole("heading", { level: 1, name: copy.today, exact: true })).toBeVisible();
    const block = (name: string) => page.getByRole("article", { name, exact: true });

    await expect(block(copy.week).getByRole("button", { name: EVENT })).toHaveText(`18:30 ${EVENT}`);
    await expect(block(copy.budget)).toContainText(copy.dayNote);
    await expect(block(copy.settle).locator(".settle-total")).toHaveText([copy.settleText]);
    // shopping_list.spec leaves items behind in a full run, so the counts are pinned by shape and the item by name.
    await expect(block(copy.shopping).locator(".meter-note")).toHaveText(copy.shoppingText);
    const todayBudget = await block(copy.budget).locator(".figure").innerText();
    const todaySettle = await block(copy.settle).locator(".settle-total").allInnerTexts();
    const todayShopping = await block(copy.shopping).locator(".meter-note").innerText();
    const todayItems = await block(copy.shopping).locator(".today-items").innerText();

    await block(copy.budget).getByRole("button", { name: copy.openBudget }).click();
    await expect(page.locator("main .budget-summary .figure")).toHaveText(todayBudget);
    await page.goto("/");
    await expect(page.locator("article[data-block=shopping] p.meter-note")).toBeVisible();
    await block(copy.settle).getByRole("button", { name: copy.openSettle }).click();
    await expect(page.getByRole("region", { name: copy.balance }).locator(".settle-total")).toHaveText(todaySettle);
    await page.goto("/");
    await expect(page.locator("article[data-block=shopping] p.meter-note")).toBeVisible();
    await block(copy.shopping).getByRole("button", { name: copy.openShopping }).click();
    await expect(page.locator("main p.meter-note").filter({ hasText: /^(Do kupienia|To buy): / })).toHaveText(todayShopping);
    const openNames = await page.locator("#shopping-to-buy-title + ul .shopping-name").evaluateAll((buttons) => buttons.map((button) => button.firstChild?.textContent ?? ""));
    expect(openNames).toContain(GROCERY);
    expect(todayItems.startsWith(openNames.slice(0, 5).join(" · "))).toBe(true);

    await page.evaluate(() => localStorage.removeItem("casita.today.order"));
    await page.goto("/");
    await expect(page.locator("article[data-block=shopping] p.meter-note")).toBeVisible();
    const blockIds = page.locator("article.today-card");
    await page.getByRole("button", { name: `${copy.moveDown}${copy.week}` }).click();
    await expect.poll(() => blockIds.evaluateAll((cards) => cards.map((card) => card.getAttribute("data-block")))).toEqual(copy.orderAfterMove);
    await page.reload();
    await expect(page.locator("article[data-block=shopping] p.meter-note")).toBeVisible();
    await expect.poll(() => blockIds.evaluateAll((cards) => cards.map((card) => card.getAttribute("data-block")))).toEqual(copy.orderAfterMove);
  }
  expect(errors).toEqual([]);
});

import { test, expect, type Browser, type Page } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";

const SYNC_TIMEOUT_MS = 12_000;
const TEST_TIMEOUT_MS = 90_000;
/** Same as e2e/server.ts, so the browser and the server agree on which day is "today". */
const SERVER_NOW = new Date("2026-11-01T10:00:00+01:00");

async function openShopping(browser: Browser, partner: "Patryk" | "Marlena", width: number, serviceWorkers: "allow" | "block" = "block") {
  const context = await browser.newContext({ serviceWorkers, viewport: { width, height: width === 390 ? 844 : 900 } });
  const page = await context.newPage();
  await page.clock.install({ time: SERVER_NOW });
  await page.goto("/login");
  await page.getByRole("button", { name: "Polski", exact: true }).click();
  await loginViaKeypad(page, partner);
  await page.goto("/?tab=shopping");
  await expect(page.getByRole("heading", { name: "Lista zakupów", level: 1 })).toBeVisible();
  return page;
}

const section = (page: Page, name: string) => page.getByRole("region", { name });

test.describe("Shared grocery list on Zakupy", () => {
  test("two phones see each other's added, ticked, edited and deleted items within seconds", async ({ browser }) => {
    test.setTimeout(TEST_TIMEOUT_MS);
    const patryk = await openShopping(browser, "Patryk", 390);
    const marlena = await openShopping(browser, "Marlena", 1440);
    const runId = Date.now();
    const oatMilk = `Mleko owsiane ${runId}`;
    const soyMilk = `Mleko sojowe ${runId}`;

    await patryk.getByRole("button", { name: "Dodaj", exact: true }).click();
    await patryk.getByRole("button", { name: "Do listy zakupów" }).click();
    const sheet = patryk.getByRole("dialog", { name: "Dodaj do listy zakupów" });
    await sheet.getByRole("textbox", { name: "Nazwa" }).fill(oatMilk);
    await sheet.getByRole("textbox", { name: "Ilość" }).fill("2 szt.");
    await sheet.getByRole("combobox", { name: "Sklep" }).fill("Mercadona");
    await sheet.getByRole("button", { name: "Dodaj do listy" }).click();
    await expect(sheet).toBeHidden();
    await expect(section(patryk, "Do kupienia").getByRole("checkbox", { name: oatMilk })).toBeVisible();

    const marlenaToBuy = section(marlena, "Do kupienia");
    await expect(marlenaToBuy.getByRole("checkbox", { name: oatMilk })).toBeVisible({ timeout: SYNC_TIMEOUT_MS });
    await expect(marlena.getByRole("button", { name: "Mercadona" })).toBeVisible();

    await marlena.getByRole("textbox", { name: "Nazwa" }).fill(oatMilk.toUpperCase());
    await marlena.getByRole("button", { name: "Dodaj do listy" }).click();
    await expect(marlena.getByText("Już na liście.")).toBeVisible();
    await expect(marlenaToBuy.getByRole("checkbox", { name: oatMilk })).toHaveCount(1);

    await marlenaToBuy.getByRole("checkbox", { name: oatMilk }).click();
    await expect(section(marlena, "Kupione dziś").getByRole("checkbox", { name: oatMilk })).toBeChecked();
    await expect(section(patryk, "Kupione dziś").getByRole("checkbox", { name: oatMilk })).toBeChecked({ timeout: SYNC_TIMEOUT_MS });

    await section(patryk, "Kupione dziś").getByRole("checkbox", { name: oatMilk }).click();
    await expect(marlenaToBuy.getByRole("checkbox", { name: oatMilk })).not.toBeChecked({ timeout: SYNC_TIMEOUT_MS });

    await marlena.getByRole("button", { name: `Edytuj: ${oatMilk}` }).click();
    const editor = marlena.getByRole("form", { name: "Edytuj produkt" });
    await editor.getByRole("textbox", { name: "Nazwa" }).fill(soyMilk);
    await editor.getByRole("button", { name: "Zapisz", exact: true }).click();
    await expect(section(patryk, "Do kupienia").getByRole("checkbox", { name: soyMilk })).toBeVisible({ timeout: SYNC_TIMEOUT_MS });

    await patryk.getByRole("button", { name: `Edytuj: ${soyMilk}` }).click();
    await patryk.getByRole("form", { name: "Edytuj produkt" }).getByRole("button", { name: "Usuń" }).click();
    await expect(section(patryk, "Do kupienia").getByRole("checkbox", { name: soyMilk })).toBeHidden();
    await expect(marlenaToBuy.getByRole("checkbox", { name: soyMilk })).toBeHidden({ timeout: SYNC_TIMEOUT_MS });
  });

  test("an item added offline reaches the other phone after reconnecting, and Zakupy opens offline with the last list", async ({ browser }) => {
    test.setTimeout(TEST_TIMEOUT_MS);
    const runId = Date.now();
    const bread = `Chleb ${runId}`;
    const coffee = `Kawa ${runId}`;
    const patryk = await openShopping(browser, "Patryk", 390, "allow");
    await patryk.evaluate(async () => {
      await navigator.serviceWorker.ready;
      if (!navigator.serviceWorker.controller) {
        await new Promise<void>((resolve) => navigator.serviceWorker.addEventListener("controllerchange", () => resolve(), { once: true }));
      }
    });
    await patryk.getByRole("textbox", { name: "Nazwa" }).fill(bread);
    await patryk.getByRole("button", { name: "Dodaj do listy" }).click();
    await patryk.reload();
    await expect(section(patryk, "Do kupienia").getByRole("checkbox", { name: bread })).toBeVisible();

    await patryk.context().setOffline(true);
    await patryk.reload();
    await expect(section(patryk, "Do kupienia").getByRole("checkbox", { name: bread })).toBeVisible();
    await patryk.getByRole("textbox", { name: "Nazwa" }).fill(coffee);
    await patryk.getByRole("button", { name: "Dodaj do listy" }).click();
    await expect(section(patryk, "Do kupienia").getByRole("checkbox", { name: coffee })).toBeVisible();

    const marlena = await openShopping(browser, "Marlena", 1440);
    await expect(section(marlena, "Do kupienia").getByRole("checkbox", { name: bread })).toBeVisible();
    await expect(section(marlena, "Do kupienia").getByRole("checkbox", { name: coffee })).toBeHidden();

    await patryk.context().setOffline(false);
    await expect(section(marlena, "Do kupienia").getByRole("checkbox", { name: coffee })).toBeVisible({ timeout: SYNC_TIMEOUT_MS });
  });

  test("a name bought 3 times becomes a usual item that adds itself to the list once", async ({ browser }) => {
    test.setTimeout(TEST_TIMEOUT_MS);
    const cheese = `Ser ${Date.now()}`;
    const patryk = await openShopping(browser, "Patryk", 390);
    const toBuy = section(patryk, "Do kupienia");
    for (let purchase = 0; purchase < 3; purchase++) {
      await patryk.getByRole("textbox", { name: "Nazwa" }).fill(purchase === 1 ? cheese.toUpperCase() : cheese);
      await patryk.getByRole("button", { name: "Dodaj do listy" }).click();
      await toBuy.getByRole("checkbox", { name: cheese }).click();
      await expect(toBuy.getByRole("checkbox", { name: cheese })).toBeHidden();
    }

    const chip = section(patryk, "Zwykłe produkty").getByRole("button", { name: cheese });
    await expect(chip).toBeEnabled();
    await chip.click();
    await expect(toBuy.getByRole("checkbox", { name: cheese })).toBeVisible();
    await expect(chip).toBeDisabled();
  });

  test("today's shopping saves as a groceries expense with the shop as the note and shows on Pieniądze", async ({ browser }) => {
    test.setTimeout(TEST_TIMEOUT_MS);
    const shop = `Sklep ${Date.now()}`;
    const page = await (await browser.newContext({ serviceWorkers: "block" })).newPage();
    await page.clock.install({ time: SERVER_NOW });
    await page.goto("/login");
    await page.getByRole("button", { name: "Polski", exact: true }).click();
    await loginViaKeypad(page, "Patryk");
    await page.goto("/?tab=shopping");

    await page.getByRole("textbox", { name: "Nazwa" }).fill(`Pomidory ${shop}`);
    await page.getByRole("combobox", { name: "Sklep" }).fill(shop);
    await page.getByRole("button", { name: "Dodaj do listy" }).click();
    await section(page, "Do kupienia").getByRole("checkbox", { name: `Pomidory ${shop}` }).click();
    await expect(section(page, "Do kupienia").getByRole("checkbox", { name: `Pomidory ${shop}` })).toBeHidden();
    await expect(section(page, "Kupione dziś").getByRole("checkbox", { name: `Pomidory ${shop}` })).toBeChecked();

    await page.getByRole("button", { name: "Zapisz te zakupy jako wydatek" }).click();
    const sheet = page.getByRole("dialog", { name: "Dodaj wydatek" });
    await expect(sheet.getByRole("combobox", { name: "Główna" }).locator("option:checked")).toHaveText("Jedzenie");
    await expect(sheet.getByRole("combobox", { name: "Podkategoria" }).locator("option:checked")).toHaveText("Zakupy spożywcze");
    await expect(sheet.getByRole("textbox", { name: "Notatka" })).toHaveValue(new RegExp(shop));
    await sheet.getByRole("textbox", { name: "Kwota" }).fill("23,40");
    await sheet.getByRole("button", { name: "Zapisz wydatek", exact: true }).click();
    await expect(sheet).toBeHidden();

    await page.goto("/?tab=money");
    await expect(page.getByRole("button", { name: new RegExp(shop) })).toContainText("23,40 €");
  });

  test("a thing to buy shows in the month's budget, and once bought through an expense moves to Kupione", async ({ browser }) => {
    test.setTimeout(TEST_TIMEOUT_MS);
    const lamp = `Lampa ${Date.now()}`;
    const page = await (await browser.newContext({ serviceWorkers: "block", viewport: { width: 1440, height: 900 } })).newPage();
    await page.clock.install({ time: SERVER_NOW });
    await page.goto("/login");
    await page.getByRole("button", { name: "Polski", exact: true }).click();
    await loginViaKeypad(page, "Patryk");
    await page.goto("/?tab=shopping");
    const things = section(page, "Rzeczy do kupienia");

    await things.getByRole("button", { name: "Dodaj rzecz" }).click();
    const form = things.getByRole("form", { name: "Dodaj rzecz" });
    await form.getByRole("textbox", { name: "Nazwa" }).fill(lamp);
    await form.getByRole("textbox", { name: "Cena (€)" }).fill("1249,90");
    await form.getByRole("combobox", { name: "Priorytet" }).selectOption({ label: "wysoki" });
    await form.getByRole("textbox", { name: "Link (opcjonalnie)" }).fill("https://example.com/lampa");
    await form.getByRole("button", { name: "Dodaj rzecz" }).click();
    await expect(form).toBeHidden();
    const row = things.getByRole("listitem").filter({ hasText: lamp });
    await expect(row).toContainText("Priorytet: wysoki");
    await expect(row).toContainText("1 249,90 €");
    await expect(row.getByRole("link", { name: "Zobacz ofertę" })).toHaveAttribute("target", "_blank");
    const total = (await things.locator(".thing-total .amount").textContent())!;

    await page.goto("/?tab=money");
    await page.getByRole("link", { name: `Rzeczy do kupienia: ${total}` }).click();
    await expect(page.getByRole("heading", { name: "Lista zakupów", level: 1 })).toBeVisible();

    await things.getByRole("button", { name: `Kupione: ${lamp}` }).click();
    const sheet = page.getByRole("dialog", { name: "Dodaj wydatek" });
    await expect(sheet.getByRole("textbox", { name: "Kwota" })).toHaveValue("1249,90");
    await expect(sheet.getByRole("textbox", { name: "Notatka" })).toHaveValue(lamp);
    await sheet.getByRole("combobox", { name: "Główna" }).selectOption({ label: "Dom" });
    await sheet.getByRole("button", { name: "Zapisz wydatek", exact: true }).click();
    await expect(sheet).toBeHidden();

    await expect(things.getByRole("button", { name: `Kupione: ${lamp}` })).toBeHidden({ timeout: SYNC_TIMEOUT_MS });
    await things.getByText(/^Kupione: \d+$/).click();
    await expect(things.getByRole("listitem").filter({ hasText: lamp })).toContainText("1 249,90 €");
  });
});

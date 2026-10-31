import { test, expect, type Locator } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import fs from "node:fs";
import path from "node:path";

test.use({ serviceWorkers: "block" });

const EVIDENCE = path.resolve(".scratch/plain-language-en-pl/evidence/80/repair-claude-1/browser");
const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
const MIN_TOUCH_SIZE_PX = 44;
const JOURNEY_TIMEOUT_MS = 120_000;
const DESKTOP_NAV_BREAKPOINT_PX = 1024;

function inLanguage<T>(language: "en" | "pl", english: T, polish: T): T {
  return language === "pl" ? polish : english;
}

async function checkControls(container: Locator) {
  const controls = await container.locator("button").evaluateAll(elements => elements.map(element => {
    const box = element.getBoundingClientRect();
    return { label: element.getAttribute("aria-label") ?? element.textContent?.trim(), width: box.width, height: box.height };
  }).filter(control => control.width > 0 && control.height > 0));
  for (const control of controls) {
    expect(control.width, control.label).toBeGreaterThanOrEqual(MIN_TOUCH_SIZE_PX);
    expect(control.height, control.label).toBeGreaterThanOrEqual(MIN_TOUCH_SIZE_PX);
  }
  return controls;
}

test("login errors follow a language switch and remain clear after reload", async ({ page }) => {
  await page.setExtraHTTPHeaders({ "x-forwarded-for": "10.80.0.1" });
  await page.goto("/login");
  for (const digit of ["1", "2", "3", "4"]) await page.getByRole("button", { name: digit, exact: true }).click();
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Incorrect PIN.");
  await page.getByRole("button", { name: "Polski", exact: true }).click();
  await expect(page.locator("main").getByRole("alert")).toContainText("Nieprawidłowy PIN.");
  await expect(page.locator("html")).toHaveAttribute("lang", "pl");
  await page.getByRole("button", { name: "Usuń ostatnią cyfrę" }).click();
  await expect(page.locator('input[name="pin"]')).toHaveValue("123");
  await page.getByRole("button", { name: "Wyczyść PIN" }).click();
  await expect(page.getByRole("button", { name: "Zaloguj się", exact: true })).toBeDisabled();
  await page.reload();
  await expect(page.getByText("Wybierz swoje imię i wpisz 4-cyfrowy PIN.")).toBeVisible();
});

for (const language of ["en", "pl"] as const) {
  for (const viewport of VIEWPORTS) {
    test(`shared screens retain ${language} at ${viewport.width}px`, async ({ page, context }) => {
      test.setTimeout(JOURNEY_TIMEOUT_MS);
      fs.mkdirSync(EVIDENCE, { recursive: true });
      const prefix = `${language}-${viewport.width}`;
      const errors: string[] = [];
      page.on("pageerror", error => errors.push(error.message));
      page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
      await page.setViewportSize(viewport);
      await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
      await page.goto("/login");
      await page.getByRole("button", { name: inLanguage(language, "English", "Polski"), exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      await expect(page.getByText(inLanguage(language, "Access protected by your PIN", "Dostęp chroniony PIN-em"))).toBeVisible();
      const loginControls = await checkControls(page.locator("main"));
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-login.png`), fullPage: true, animations: "disabled" });
      const response = await page.reload();
      expect(await response!.text()).toContain(`<html lang="${language}"`);
      await expect(page.getByRole("button", { name: inLanguage(language, "Sign in", "Zaloguj się"), exact: true })).toBeDisabled();
      await loginViaKeypad(page);
      await expect(page.locator("html")).toHaveAttribute("lang", language);
      await expect(page.getByRole("tab", { name: inLanguage(language, /^Overview/, /^Przegląd/) })).toBeVisible();
      await expect(page.getByRole("tab")).toHaveCount(9);
      const headerControls = await checkControls(page.locator("header"));
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-shell.png`), fullPage: true, animations: "disabled" });

      await page.keyboard.press("Control+k");
      const search = page.getByRole("dialog", { name: inLanguage(language, "Search", "Wyszukiwanie"), exact: true });
      const searchControls = await checkControls(search);
      await search.getByRole("textbox").fill("zzzz-no-such-item");
      await expect(search.getByText(inLanguage(language, /No results/, /Brak wyników/))).toBeVisible();
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-empty-search.png`), animations: "disabled" });
      await search.getByRole("textbox").fill(inLanguage(language, "Move settings", "Ustawienia przeprowadzki"));
      await search.getByRole("option").first().click();
      const settings = page.getByRole("dialog", { name: inLanguage(language, "Move settings", "Ustawienia przeprowadzki"), exact: true });
      await expect(settings).toBeVisible();
      const settingsControls = await checkControls(settings);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-settings-general.png`), animations: "disabled" });
      await settings.getByRole("button", { name: inLanguage(language, "Pets", "Zwierzęta"), exact: true }).click();
      await expect(settings.getByRole("option", { name: inLanguage(language, "Cats", "Koty"), exact: true })).toBeAttached();
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-settings-pets.png`), animations: "disabled" });
      await settings.getByRole("button", { name: inLanguage(language, "Car and luggage", "Samochód i bagaż"), exact: true }).click();
      await expect(settings.getByText(inLanguage(language, "Car model", "Model samochodu"), { exact: true })).toBeVisible();
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-settings-car.png`), animations: "disabled" });
      await settings.getByRole("button", { name: inLanguage(language, "Income and rent", "Dochody i najem"), exact: true }).click();
      await expect(settings.getByText(inLanguage(language, "How we split expenses", "Podział wydatków"))).toBeVisible();
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-settings-money.png`), animations: "disabled" });
      await context.setOffline(true);
      await settings.getByRole("button", { name: /Save Changes|Zapisz Zmiany/i }).click();
      await expect(settings.getByRole("alert")).toHaveText(inLanguage(language, "Trip changes need an internet connection. Nothing was saved or queued.", "Zmiany podróży wymagają internetu. Niczego nie zapisano ani nie dodano do kolejki."));
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-settings-offline.png`), animations: "disabled" });
      await context.setOffline(false);
      await page.keyboard.press("Escape");

      if (viewport.width < DESKTOP_NAV_BREAKPOINT_PX) {
        await page.getByRole("button", { name: inLanguage(language, "Open all sections", "Otwórz wszystkie sekcje") }).click();
        await expect(page.getByText(inLanguage(language, "All sections", "Wszystkie sekcje"), { exact: true })).toBeVisible();
        await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-menu.png`), animations: "disabled" });
      }
      await page.getByRole("button", { name: inLanguage(language, "App status", "Stan aplikacji"), exact: true }).click();
      const diagnostics = page.getByRole("dialog", { name: inLanguage(language, "App status and backups", "Stan aplikacji i kopie zapasowe") });
      await expect(diagnostics.getByText(inLanguage(language, "This computer (SQLite)", "Ten komputer (SQLite)"))).toBeVisible();
      const diagnosticsControls = await checkControls(diagnostics);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-diagnostics.png`), animations: "disabled" });
      const downloadPromise = page.waitForEvent("download");
      await diagnostics.getByRole("button", { name: inLanguage(language, "Download backup", "Pobierz kopię"), exact: true }).click();
      const download = await downloadPromise;
      expect(await download.failure()).toBeNull();
      expect(download.suggestedFilename()).toMatch(/^valencia-db-backup-\d{4}-\d{2}-\d{2}\.json$/);
      await page.route("**/api/diagnostics/health", route => route.fulfill({ status: 503 }));
      await diagnostics.getByRole("button", { name: inLanguage(language, "Check again", "Sprawdź ponownie") }).click();
      await expect(diagnostics.getByRole("alert")).toContainText(inLanguage(language, "Could not check the app", "Nie udało się sprawdzić aplikacji"));
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-diagnostics-failed.png`), animations: "disabled" });
      const hasOverflow = await diagnostics.evaluate(element => element.scrollWidth > element.clientWidth);
      expect(hasOverflow).toBe(false);
      // The deliberately intercepted 503 produces a browser network diagnostic.
      expect(errors.filter(error => !error.includes("503"))).toEqual([]);
      fs.writeFileSync(path.join(EVIDENCE, `${prefix}-observations.json`), JSON.stringify({ language, viewport, hasOverflow, loginControls, headerControls, searchControls, settingsControls, diagnosticsControls, errors }, null, 2));
    });
  }
}

import { test, expect, type Locator } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import fs from "node:fs";
import path from "node:path";

test.use({ serviceWorkers: "block" });

const EVIDENCE = path.resolve("test-results/language-evidence/shared_language");
const VIEWPORTS = [{ width: 1440, height: 900 }, { width: 390, height: 844 }];
const MIN_TOUCH_SIZE_PX = 44;
const JOURNEY_TIMEOUT_MS = 120_000;
const DESKTOP_NAV_BREAKPOINT_PX = 900;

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
      const isPhone = viewport.width < DESKTOP_NAV_BREAKPOINT_PX;
      await expect(page.getByRole("button", { name: inLanguage(language, "Tasks", "Zadania"), exact: true })).toHaveAttribute("aria-current", "page");
      const mainNav = page.getByRole("navigation", { name: isPhone ? inLanguage(language, "Main menu", "Menu główne") : inLanguage(language, "Sections", "Sekcje"), exact: true });
      await expect(mainNav.getByRole("button")).toHaveCount(isPhone ? 5 : 8);
      const shellControls = await checkControls(page.locator(".side-menu, .phone-header, .phone-tabs"));
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-shell.png`), fullPage: true, animations: "disabled" });

      if (isPhone) await page.getByRole("button", { name: inLanguage(language, "More: Documents, Pets, Settings", "Więcej: Dokumenty, Zwierzęta, Ustawienia") }).click();
      const settingsMenu = isPhone ? page.getByRole("dialog") : mainNav;
      await settingsMenu.getByRole("button", { name: inLanguage(language, "Settings", "Ustawienia"), exact: true }).click();
      const settings = page.getByRole("region", { name: inLanguage(language, "Settings", "Ustawienia"), exact: true });
      await expect(settings).toBeVisible();
      await expect(page).toHaveURL(/[?&]tab=settings$/);
      const settingsControls = await checkControls(settings);
      await settings.getByRole("button", { name: inLanguage(language, "Pets", "Zwierzęta"), exact: true }).click();
      await expect(settings.getByRole("option", { name: inLanguage(language, "Cats", "Koty"), exact: true })).toBeAttached();
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-settings-pets.png`), animations: "disabled" });
      await settings.getByRole("button", { name: inLanguage(language, "Income and rent", "Dochody i najem"), exact: true }).click();
      await expect(settings.getByText(inLanguage(language, "How we split expenses", "Podział wydatków"))).toBeVisible();
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-settings-money.png`), animations: "disabled" });
      const downloadPromise = page.waitForEvent("download");
      await settings.getByRole("button", { name: inLanguage(language, "Download backup", "Pobierz kopię"), exact: true }).click();
      const download = await downloadPromise;
      expect(await download.failure()).toBeNull();
      expect(download.suggestedFilename()).toMatch(/^valencia-db-backup-\d{4}-\d{2}-\d{2}\.json$/);
      const hasOverflow = await settings.evaluate(element => element.scrollWidth > element.clientWidth);
      expect(hasOverflow).toBe(false);
      // Service workers are blocked here, so load every font face now as the worker cache would.
      // allSettled: next/font fallback faces use local("Arial"), which Linux CI does not have.
      await page.evaluate(() => Promise.allSettled([...document.fonts].map(font => font.load())));
      await context.setOffline(true);
      await settings.getByRole("button", { name: /Save Changes|Zapisz Zmiany/i }).click();
      await expect(settings.getByRole("alert")).toHaveText(inLanguage(language, "Settings changes need an internet connection. Nothing was saved or queued.", "Zmiany ustawień wymagają internetu. Niczego nie zapisano ani nie dodano do kolejki."));
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-settings-offline.png`), animations: "disabled" });
      await context.setOffline(false);
      const otherLanguage = language === "pl" ? "en" : "pl";
      await settings.getByRole("button", { name: inLanguage(language, "Polski", "English"), exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", otherLanguage);
      await page.reload();
      await expect(page.locator("html")).toHaveAttribute("lang", otherLanguage);
      await expect(page.getByRole("region", { name: inLanguage(language, "Ustawienia", "Settings"), exact: true })).toBeVisible();
      await page.getByRole("button", { name: inLanguage(language, "English", "Polski"), exact: true }).click();
      await expect(page.locator("html")).toHaveAttribute("lang", language);

      if (isPhone) {
        await page.getByRole("button", { name: inLanguage(language, "More: Documents, Pets, Settings", "Więcej: Dokumenty, Zwierzęta, Ustawienia") }).click();
        await expect(page.getByRole("dialog", { name: inLanguage(language, "More", "Więcej") })).toBeVisible();
        await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-menu.png`), animations: "disabled" });
      }
      expect(errors).toEqual([]);
      fs.writeFileSync(path.join(EVIDENCE, `${prefix}-observations.json`), JSON.stringify({ language, viewport, hasOverflow, loginControls, shellControls, settingsControls, errors }, null, 2));
    });
  }
}

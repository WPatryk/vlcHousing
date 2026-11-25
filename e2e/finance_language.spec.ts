import { test, expect, type Locator } from "@playwright/test";
import { loginViaKeypad } from "./helpers/auth";
import fs from "node:fs";
import path from "node:path";

const EVIDENCE = path.resolve("test-results/language-evidence/finance_language");
const MIN_TOUCH_PX = 44;
const JOURNEY_TIMEOUT_MS = 180_000;
test.use({ serviceWorkers: "block" });

async function measure(container: Locator) {
  return container.locator('button, input:not([type="hidden"]), select, textarea, a').evaluateAll(elements => elements.map(element => {
    const input = element as HTMLInputElement;
    const target = input.type === "checkbox" ? input.closest("label") ?? input.labels?.[0] ?? input : element;
    const box = target.getBoundingClientRect();
    return { label: element.getAttribute("aria-label") ?? input.labels?.[0]?.textContent?.trim() ?? element.textContent?.trim(), width: box.width, height: box.height };
  }).filter(box => box.width > 0 && box.height > 0));
}

for (const language of ["en", "pl"] as const) for (const width of [1440, 390]) {
  test(`Spanish taxes use ${language} at ${width}px`, async ({ page }) => {
    test.setTimeout(JOURNEY_TIMEOUT_MS);
    page.setDefaultTimeout(15_000);
    fs.mkdirSync(EVIDENCE, { recursive: true });
    const word = <T>(en: T, pl: T): T => language === "pl" ? pl : en;
    const prefix = `${language}-${width}`;
    const errors: string[] = [];
    const measurements: Record<string, Awaited<ReturnType<typeof measure>>> = {};
    const overflows: string[] = [];
    page.on("pageerror", error => errors.push(error.message));
    page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
    await page.setViewportSize({ width, height: width === 390 ? 844 : 900 });
    await page.clock.install({ time: new Date("2026-11-01T10:00:00+01:00") });
    await page.goto("/login");
    await page.getByRole("button", { name: word("English", "Polski"), exact: true }).click();
    await loginViaKeypad(page);
    const capture = async (name: string, container: Locator) => {
      measurements[name] = await measure(container);
      if (await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)) overflows.push(name);
      await page.screenshot({ path: path.join(EVIDENCE, `${prefix}-${name}.png`), fullPage: false, animations: "disabled" });
    };
    await page.goto("/?tab=valencia-landing");
    await page.locator("main summary").filter({ hasText: word("Tools", "Narzędzia") }).click();
    await expect(page.getByRole("heading", { name: word("Taxes in Spain or Poland", "Podatki w Hiszpanii czy w Polsce") })).toBeVisible();
    const tax = page.getByRole("heading", { name: word("Taxes in Spain or Poland", "Podatki w Hiszpanii czy w Polsce") }).locator("../../..");
    await page.getByRole("heading", { name: word("Taxes in Spain or Poland", "Podatki w Hiszpanii czy w Polsce") }).scrollIntoViewIfNeeded();
    await capture("tax", tax);
    const taxPercentage = page.getByText(word("27.1%", "27,1%"), { exact: true });
    await expect(taxPercentage).toBeVisible();
    await taxPercentage.scrollIntoViewIfNeeded();
    await capture("tax-results", tax);
    fs.writeFileSync(path.join(EVIDENCE, `${prefix}-observations.json`), JSON.stringify({ errors, overflows, measurements }, null, 2));
    expect(errors).toEqual([]);
    expect(overflows).toEqual([]);
    for (const [state, controls] of Object.entries(measurements)) for (const control of controls) {
      expect.soft(control.width, `${state}: ${control.label}`).toBeGreaterThanOrEqual(MIN_TOUCH_PX);
      expect.soft(control.height, `${state}: ${control.label}`).toBeGreaterThanOrEqual(MIN_TOUCH_PX);
    }
  });
}

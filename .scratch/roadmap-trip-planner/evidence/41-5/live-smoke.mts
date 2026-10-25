import { chromium, expect } from "@playwright/test";
import { createHmac } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";

if (process.env.TURSO_DATABASE_URL !== undefined) throw new Error("Remote DB variable is set");
if (/^TURSO_/m.test(readFileSync(".env.local", "utf8"))) throw new Error("Remote settings found");
process.loadEnvFile(".env.local");
const secret = process.env.SESSION_SECRET;
if (!secret) throw new Error("Missing local session configuration");
const folder = ".scratch/roadmap-trip-planner/evidence/41-5";
const browser = await chromium.launch();
const results: { language: string; width: number; height: number; consoleErrors: string[]; pageErrors: string[] }[] = [];
try {
  for (const language of ["en", "pl"]) {
    for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
      const context = await browser.newContext({ baseURL: "http://localhost:3002", viewport });
      const signature = createHmac("sha256", secret).update("Patryk").digest("hex");
      await context.addCookies([
        { name: "vlc_partner_session", value: `Patryk.${signature}`, url: "http://localhost:3002", httpOnly: true, sameSite: "Lax" },
        { name: "vlc_lang", value: language, url: "http://localhost:3002" },
      ]);
      const page = await context.newPage();
      const consoleErrors: string[] = [];
      const pageErrors: string[] = [];
      page.on("console", message => { if (message.type() === "error") consoleErrors.push(message.text()); });
      page.on("pageerror", error => pageErrors.push(error.message));
      await page.goto("/");
      await expect(page.locator("header")).toBeVisible();
      await expect(page.getByRole("button", { name: language === "en" ? "🇬🇧 EN" : "🇵🇱 PL", exact: true })).toBeVisible();
      await page.getByRole("button", { name: language === "en" ? "🇬🇧 EN" : "🇵🇱 PL", exact: true }).click();
      await page.screenshot({ path: `${folder}/${viewport.width}-${language}-overview.png`, fullPage: true, caret: "initial" });
      // The desktop navigation selects the same workspace before exercising its mobile layout.
      await page.setViewportSize({ width: 1440, height: 900 });
      await page.getByRole("tab").filter({ hasText: language === "en" ? /Road Trip|Route A Transit/ : /Trasa Samochodowa|Trasa A/ }).click();
      await page.setViewportSize(viewport);
      await expect(page.getByText(language === "en" ? "Warsaw ➔ Valencia Road Trip & Live Transit Hub" : "Trasa Samochodowa Warszawa ➔ Walencja (Trasa A)").first()).toBeVisible();
      await page.screenshot({ path: `${folder}/${viewport.width}-${language}-roadtrip.png`, fullPage: true, caret: "initial" });
      expect(consoleErrors).toEqual([]);
      expect(pageErrors).toEqual([]);
      results.push({ language, ...viewport, consoleErrors, pageErrors });
      await context.close();
    }
  }
} finally {
  writeFileSync(`${folder}/live-smoke-results.json`, JSON.stringify(results, null, 2));
  await browser.close();
}
console.log(JSON.stringify(results, null, 2));

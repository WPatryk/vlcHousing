import { chromium } from "@playwright/test";
import fs from "fs";
const env = Object.fromEntries(
  fs
    .readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l.includes("="))
    .map((l) => [
      l.split("=")[0],
      l.slice(l.indexOf("=") + 1).replace(/^["']|["']$/g, ""),
    ]),
);
const pin = env.APP_PIN_PATRYK,
  label = process.argv[2],
  out = `.scratch/deps-audit-2026-10/${label}`;
fs.mkdirSync(out, { recursive: true });
const browser = await chromium.launch();
const res = [];
class Skip extends Error {}
for (const [name, vp] of [
  ["desktop", { width: 1440, height: 900 }],
  ["mobile", { width: 390, height: 844 }],
]) {
  const ctx = await browser.newContext({
    viewport: vp,
    baseURL: "http://localhost:3009",
  });
  const page = await ctx.newPage();
  const errs = [];
  page.on("console", (m) => {
    if (m.type() === "error") errs.push(m.text().slice(0, 200));
  });
  page.on("pageerror", (e) =>
    errs.push("pageerror: " + String(e).slice(0, 200)),
  );
  const step = async (nameOfStep, fn) => {
    try {
      await fn();
      res.push(`${name} ${nameOfStep}: ok`);
    } catch (error) {
      if (error instanceof Skip) {
        res.push(`${name} ${nameOfStep}: SKIP ${error.message}`);
      } else {
        process.exitCode = 1;
        res.push(`${name} ${nameOfStep}: FAIL ${String(error).split("\n")[0]}`);
      }
    }
  };
  await step("login", async () => {
    await page.goto("/login");
    for (const d of pin)
      await page.getByRole("button", { name: d, exact: true }).click();
    await page
      .getByRole("button", { name: /Unlock Relocation Hub|Odblokuj/i })
      .click();
    await page.waitForURL("**/", { timeout: 15000 });
  });
  await step("mission-control", async () => {
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `${out}/${name}-mission.png` });
  });
  await step("onboarding-invalid", async () => {
    const dlg = page.getByRole("dialog");
    if (!(await dlg.isVisible({ timeout: 3000 }).catch(() => false)))
      throw new Skip(
        "onboarding wizard not shown (profile already initialised)",
      );
    const city = dlg.locator('input[type="date"]');
    const orig = await city.inputValue();
    await city.fill("");
    await dlg
      .getByRole("button", { name: /Initialize project|Zapisz|Save/i })
      .last()
      .click();
    await page.waitForTimeout(500);
    const errCount = await dlg.locator("p.text-rose-600").count();
    if (errCount < 1) throw new Error("no field errors shown");
    res.push(`${name} invalid input -> field errors shown: ${errCount}`);
    await page.screenshot({ path: `${out}/${name}-form-invalid.png` });
    await city.fill(orig);
  });
  await step("onboarding-valid", async () => {
    const dlg = page.getByRole("dialog");
    if (!(await dlg.isVisible().catch(() => false)))
      throw new Skip("onboarding wizard not shown");
    for (let i = 0; i < 8 && (await dlg.isVisible()); i++) {
      await dlg
        .locator("button:visible")
        .filter({ hasText: /Initialize|Next|Dalej|Finish|Save|Zapisz/i })
        .last()
        .click();
      await page.waitForTimeout(700);
    }
    if (await dlg.isVisible()) throw new Error("wizard still open");
    await page.screenshot({ path: `${out}/${name}-form-valid.png` });
  });
  await step("settings-valid", async () => {
    const sb = page.locator("button:visible:has(svg.lucide-settings)");
    if (!(await sb.count()))
      throw new Skip("settings entry not exposed at this viewport");
    await sb.first().click();
    const dlg = page.getByRole("dialog");
    await dlg.waitFor();
    const oc = dlg.locator("input").nth(1);
    const ov = await oc.inputValue();
    await oc.fill("");
    await dlg
      .getByRole("button", { name: /Save|Zapisz/i })
      .first()
      .click();
    await page.waitForTimeout(600);
    const ec = await dlg.locator("p.text-rose-600").count();
    if (ec < 1) throw new Error("settings: no field errors for invalid input");
    res.push(`${name} settings invalid input -> field errors shown: ${ec}`);
    await page.screenshot({ path: `${out}/${name}-settings-invalid.png` });
    await oc.fill(ov);
    await dlg
      .getByRole("button", { name: /Save|Zapisz/i })
      .first()
      .click();
    await page.waitForTimeout(1000);
    if (await dlg.locator("p.text-rose-600").count())
      throw new Error("errors on valid save");
    await page.screenshot({ path: `${out}/${name}-settings-saved.png` });
    await page.keyboard.press("Escape");
  });
  await step("road-trip", async () => {
    const tab = page
      .locator("button[role='tab']")
      .filter({
        hasText: /Trasa Samochodowa A|Route A Transit|Trasa Autem|Road Trip/i,
      })
      .first();
    await tab.click({ timeout: 8000 });
    await page.waitForLoadState("networkidle");
    await page.screenshot({ path: `${out}/${name}-roadtrip.png` });
  });
  res.push(
    `${name} console errors: ${errs.length}${errs.length ? " :: " + errs.join(" | ") : ""}`,
  );
  await ctx.close();
}
await browser.close();
console.log(res.join("\n"));

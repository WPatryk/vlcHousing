import { chromium } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const cookie = `Patryk.${crypto.createHmac("sha256", env.SESSION_SECRET).update("Patryk").digest("hex")}`;
const browser = await chromium.launch();
const results = [];
for (const [w, h] of [[1440, 900], [390, 844]]) for (const lang of ["en", "pl"]) for (const tab of ["", "?tab=road-trip", "?tab=warsaw-handover"]) {
  const ctx = await browser.newContext({ viewport: { width: w, height: h } });
  await ctx.addCookies([{ name: "vlc_partner_session", value: cookie, url: "http://localhost:3003" }]);
  await ctx.addInitScript(l => localStorage.setItem("vlc_lang_pref", l), lang);
  const page = await ctx.newPage();
  const errors = [];
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", e => errors.push(String(e)));
  const res = await page.goto(`http://localhost:3003/${tab}`, { waitUntil: "networkidle" });
  await page.waitForTimeout(800);
  if (w === 1440 && lang === "en" && tab === "?tab=road-trip") await page.screenshot({ path: ".scratch/roadmap-trip-planner/evidence/41-7/smoke-road-trip-1440-en.png" });
  results.push({ viewport: `${w}x${h}`, lang, tab: tab || "(home)", status: res.status(), htmlLang: await page.evaluate(() => document.documentElement.lang), errors });
  await ctx.close();
}
await browser.close();
console.log(JSON.stringify(results, null, 1));
console.log("TOTAL_ERRORS", results.reduce((n, r) => n + r.errors.length, 0));

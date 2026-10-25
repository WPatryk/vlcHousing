import { chromium } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { createClient } from "@libsql/client";

const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
const cookie = "Patryk." + crypto.createHmac("sha256", env.SESSION_SECRET).update("Patryk").digest("hex");
const base = "http://localhost:3002";
const out = ".scratch/roadmap-trip-planner/evidence/41-6b";
const db = createClient({ url: "file:" + path.join(process.cwd(), "data/properties.db") });
const log = [];
const note = (m) => { console.log(m); log.push(m); };

async function reset() {
  await db.execute("DELETE FROM trip_checkins");
  await db.execute("DELETE FROM trip_overnight_stays");
}
async function ctxFor(browser, lang, size) {
  const context = await browser.newContext({ viewport: size, hasTouch: size.width < 500, isMobile: size.width < 500 });
  await context.addCookies([{ name: "vlc_partner_session", value: cookie, url: base, httpOnly: true }]);
  await context.addInitScript(l => localStorage.setItem("vlc_lang_pref", l), lang);
  await context.addCookies([{ name: "vlc_lang", value: lang, url: base }]);
  return context;
}
const browser = await chromium.launch();
for (const lang of ["en", "pl"]) for (const [label, size] of [["1440", { width: 1440, height: 900 }], ["390", { width: 390, height: 844 }]]) {
  await reset();
  const context = await ctxFor(browser, lang, size);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror " + e.message));
  page.on("console", m => { if (m.type() === "error") errors.push("console " + m.text()); });
  const tag = `${lang}-${label}`;
  await page.clock.setFixedTime(new Date("2026-11-03T09:00:00+01:00"));
  await page.goto(base + "/?tab=road-trip");
  await page.getByTestId("trip-header").waitFor();
  await page.screenshot({ path: `${out}/${tag}-1-plan.png`, fullPage: true });
  note(`${tag} header: ` + (await page.getByTestId("trip-dates").innerText()) + " | " + (await page.getByTestId("trip-slack-badge").innerText()) + " | " + (await page.getByTestId("trip-km-progress").innerText()));
  note(`${tag} days: ` + await page.locator('[data-testid^="plan-day-"]:not([data-testid$="-lock"])').count());
  // on-schedule check-in
  await page.getByRole("button", { name: lang === "en" ? /We're at Sieradz/ : /Jesteśmy w: Sieradz/ }).click();
  await page.waitForTimeout(1500);
  note(`${tag} banner on schedule: ` + await page.getByTestId("replan-banner").count());
  // delay
  await page.clock.setFixedTime(new Date("2026-11-04T10:00:00+01:00"));
  await page.reload();
  await page.getByTestId("trip-header").waitFor();
  await page.getByRole("button", { name: lang === "en" ? /We're at Wroc/ : /Jesteśmy w: Wroc/ }).click();
  await page.getByTestId("replan-banner").waitFor();
  await page.screenshot({ path: `${out}/${tag}-2-banner.png`, fullPage: true });
  note(`${tag} banner options: ` + (await page.locator('[data-testid^="replan-option-"]').evaluateAll(n => n.map(x => x.getAttribute("data-testid")))).join(","));
  note(`${tag} slack: ` + await page.getByTestId("trip-slack-badge").innerText());
  // confirm dialog path then cancel
  const move = page.getByTestId("replan-option-add_night");
  if (await move.count()) {
    await move.getByRole("button").click();
    note(`${tag} confirm: ` + await page.getByTestId("replan-confirm-arrival").innerText());
    await page.screenshot({ path: `${out}/${tag}-3-confirm.png` });
    await page.keyboard.press("Escape");
  }
  const ext = page.getByTestId("replan-option-extend_today");
  const before = await page.getByTestId("plan-day-2").innerText();
  await ext.getByRole("button").click();
  await page.waitForTimeout(2500);
  const after = await page.getByTestId("plan-day-2").innerText();
  note(`${tag} day2 changed: ${before !== after} :: ${after.split("\n").filter(l => /Mulhouse|Karlsruhe/.test(l)).join(" / ")}`);
  await page.screenshot({ path: `${out}/${tag}-4-applied.png`, fullPage: true });
  // small-target audit
  const small = await page.evaluate(() => [...document.querySelectorAll("main button, main a, main input, main select, [role=dialog] button")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 43.9 || r.width < 43.9); }).map(e => (e.textContent || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 40) + ` ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`));
  note(`${tag} controls <44px: ` + JSON.stringify(small.slice(0, 15)));
  note(`${tag} errors: ` + JSON.stringify(errors));
  await context.close();
}
await browser.close();
await reset();
fs.writeFileSync(`${out}/real-run-log.txt`, log.join("\n"));

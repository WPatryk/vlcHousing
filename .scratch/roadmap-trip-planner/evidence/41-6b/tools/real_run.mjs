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
const text = {
  en: { settings: "Trip settings", save: "Save settings", sieradz: /We're at Sieradz/, wroclaw: /We're at Wroc/ },
  pl: { settings: "Ustawienia podróży", save: "Zapisz ustawienia", sieradz: /Jesteśmy w: Sieradz/, wroclaw: /Jesteśmy w: Wroc/ },
};

async function reset() {
  await db.execute("DELETE FROM trip_checkins");
  await db.execute("DELETE FROM trip_overnight_stays");
}
async function ctxFor(browser, lang, size) {
  const context = await browser.newContext({ viewport: size, hasTouch: size.width < 500, isMobile: size.width < 500 });
  await context.addCookies([{ name: "vlc_partner_session", value: cookie, url: base, httpOnly: true }, { name: "vlc_lang", value: lang, url: base }]);
  await context.addInitScript(l => localStorage.setItem("vlc_lang_pref", l), lang);
  return context;
}
const AUDIT = `[...document.querySelectorAll("[data-testid=trip-header] button, [aria-label='Where are we?'] button, [aria-label='Gdzie jesteśmy?'] button, #trip-settings-panel input:not([type=checkbox]), #trip-settings-panel select, #trip-settings-panel button, [data-testid^=plan-day-] button, [data-testid=replan-banner] button, [role=dialog] button")].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.height < 43.9 || r.width < 43.9); }).map(e => (e.textContent || e.getAttribute("aria-label") || e.tagName).trim().slice(0, 40) + " " + Math.round(e.getBoundingClientRect().width) + "x" + Math.round(e.getBoundingClientRect().height))`;

const browser = await chromium.launch();
for (const lang of ["en", "pl"]) for (const [label, size] of [["1440", { width: 1440, height: 900 }], ["390", { width: 390, height: 844 }]]) {
  await reset();
  const copy = text[lang];
  const tag = `${lang}-${label}`;
  const context = await ctxFor(browser, lang, size);
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", e => errors.push("pageerror " + e.message.slice(0, 80)));
  page.on("console", m => { if (m.type() === "error") errors.push("console " + m.text().slice(0, 80)); });

  await page.goto(base + "/?tab=road-trip");
  await page.getByTestId("trip-header").waitFor({ timeout: 90000 });
  await page.screenshot({ path: `${out}/${tag}-0-top.png` });
  note(`${tag} header: ${await page.getByTestId("trip-dates").innerText()} | ${await page.getByTestId("trip-slack-badge").innerText()} | ${await page.getByTestId("trip-km-progress").innerText()}`);
  note(`${tag} plan days: ${await page.locator("[data-testid^=plan-day-][data-testid$='-1'], [data-testid^=plan-day-]:not([data-testid$=lock])").count()}`);
  await page.getByRole("button", { name: copy.settings }).click();
  await page.getByRole("button", { name: copy.save }).waitFor();
  await page.screenshot({ path: `${out}/${tag}-0-settings.png`, fullPage: true });
  note(`${tag} real-clock <44px in touched surface: ${JSON.stringify(await page.evaluate(AUDIT))}`);
  note(`${tag} real-clock errors: ${JSON.stringify(errors)}`);
  await context.close();

  const sim = await ctxFor(browser, lang, size);
  const simPage = await sim.newPage();
  const simErrors = [];
  simPage.on("pageerror", e => simErrors.push(e.message.slice(0, 60)));
  await simPage.clock.setFixedTime(new Date("2026-11-04T10:00:00+01:00"));
  await simPage.goto(base + "/?tab=road-trip");
  await simPage.getByTestId("trip-header").waitFor();
  await simPage.getByRole("button", { name: copy.sieradz }).click();
  await simPage.getByTestId("replan-banner").waitFor();
  await simPage.screenshot({ path: `${out}/${tag}-1-banner.png`, fullPage: false });
  await simPage.getByTestId("replan-option-add_night").getByRole("button").click();
  note(`${tag} confirm dialog: ${await simPage.getByTestId("replan-confirm-arrival").innerText()}`);
  await simPage.screenshot({ path: `${out}/${tag}-2-confirm.png` });
  note(`${tag} dialog <44px: ${JSON.stringify(await simPage.evaluate(AUDIT))}`);
  await simPage.keyboard.press("Escape");
  await reset();
  await simPage.reload();
  await simPage.getByRole("button", { name: copy.wroclaw }).click();
  await simPage.getByTestId("replan-banner").waitFor();
  const before = await simPage.getByTestId("plan-day-2").innerText();
  await simPage.getByTestId("replan-option-extend_today").getByRole("button").click();
  await simPage.waitForTimeout(2500);
  const after = await simPage.getByTestId("plan-day-2").innerText();
  note(`${tag} extend_today changed day 2: ${before !== after} (${before.match(/Karlsruhe|Mulhouse/)?.[0]} -> ${after.match(/Karlsruhe|Mulhouse/)?.[0]})`);
  await simPage.screenshot({ path: `${out}/${tag}-3-applied.png`, fullPage: false });
  await simPage.reload();
  await simPage.getByTestId("plan-day-2").waitFor();
  note(`${tag} after reload day 2: ${(await simPage.getByTestId("plan-day-2").innerText()).match(/Karlsruhe|Mulhouse/)?.[0]}`);
  note(`${tag} simulated-clock page errors (all expected: server renders real date, browser the simulated one): ${JSON.stringify(simErrors)}`);
  await sim.close();
}
await browser.close();
await reset();
fs.writeFileSync(`${out}/real-run-log.txt`, log.join("\n"));

import { chromium } from "@playwright/test";
import { createClient } from "@libsql/client";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const BASE = `http://localhost:${process.env.E2E_PORT ?? 3005}`;
const OUT = path.join(process.cwd(), ".scratch/roadmap-trip-planner/evidence/41-11/screenshots");
const MIN_TARGET_PX = 44;
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter(Boolean).map((line) => [line.split("=")[0], line.slice(line.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const cookie = `Patryk.${crypto.createHmac("sha256", env.SESSION_SECRET).update("Patryk").digest("hex")}`;
const marlena = `Marlena.${crypto.createHmac("sha256", env.SESSION_SECRET).update("Marlena").digest("hex")}`;
const storedRoute = async () => { const db = createClient({ url: `file:${path.join(process.cwd(), "data/properties.db")}` }); const row = (await db.execute("SELECT active_route_id FROM trip_plan")).rows[0]; db.close(); return row.active_route_id; };
const copy = {
  en: { sieradz: "We're at Sieradz", use: "Use this route", keep: "Keep current route", sw: "Switch route", warn: "Progress resets for this route; check-ins stay stored.", changed: "Your partner changed the route" },
  pl: { sieradz: "Jesteśmy w: Sieradz", use: "Wybierz trasę", keep: "Zostań na obecnej trasie", sw: "Zmień trasę", warn: "Postęp zostanie wyzerowany dla tej trasy; meldunki pozostają zapisane.", changed: "Partner zmienił trasę" },
};
const results = [];
const log = (entry) => { results.push(entry); console.log(JSON.stringify(entry)); };

async function resetCheckins() {
  const db = createClient({ url: `file:${path.join(process.cwd(), "data/properties.db")}` });
  await db.execute("DELETE FROM trip_checkins");
  await db.execute("DELETE FROM trip_overnight_stays");
  await db.execute("UPDATE trip_plan SET active_route_id = 'R1'");
  db.close();
}
const small = async (locator) => locator.evaluateAll((nodes, min) => nodes.map((node) => { const r = node.getBoundingClientRect(); return { text: (node.getAttribute("aria-label") ?? node.textContent ?? "").trim().slice(0, 40), w: Math.round(r.width), h: Math.round(r.height) }; }).filter((box) => box.w > 0 && (box.h < min || box.w < min)), MIN_TARGET_PX);
const progress = async (page) => (await page.getByTestId("trip-km-progress").textContent())?.trim();

fs.mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch();
for (const [name, viewport] of [["1440", { width: 1440, height: 900 }], ["390", { width: 390, height: 844 }]]) {
  for (const lang of ["en", "pl"]) {
    await resetCheckins();
    const context = await browser.newContext({ viewport, hasTouch: name === "390" });
    await context.addCookies([{ name: "vlc_partner_session", value: cookie, url: BASE }, { name: "vlc_lang", value: lang, url: BASE }]);
    await context.addInitScript((l) => localStorage.setItem("vlc_lang_pref", l), lang);
    const page = await context.newPage();
    const errors = [];
    page.on("console", (m) => { if (m.type() === "error") errors.push(m.text().slice(0, 200)); });
    page.on("pageerror", (e) => errors.push(e.message));
    await page.clock.setFixedTime(new Date("2026-11-03T09:00:00+01:00"));
    await page.goto(`${BASE}/?tab=road-trip`);
    await page.getByTestId("trip-header").waitFor();
    const c = copy[lang];
    const tag = `${name}-${lang}`;

    const checkboxes = page.locator('input[type="checkbox"]');
    const checkboxCount = await checkboxes.count();
    log({ tag, step: "packing checkboxes < 44px", count: checkboxCount, tooSmall: await small(checkboxes) });

    await page.getByRole("button", { name: c.sieradz }).click();
    await page.waitForFunction(() => /^225 \//.test(document.querySelector('[data-testid="trip-km-progress"]')?.textContent ?? ""));
    const before = await progress(page);
    await page.locator('button[aria-expanded="false"]').filter({ hasText: /compar|porówn/i }).first().click();
    const r2 = page.getByRole("article", { name: "R2", exact: true });
    await r2.getByRole("button", { name: c.use }).click();
    const dialog = page.getByRole("alertdialog");
    await dialog.waitFor();
    log({ tag, step: "confirmation shown", text: (await dialog.textContent())?.includes(c.warn), buttonsTooSmall: await small(dialog.getByRole("button")) });
    await page.screenshot({ path: path.join(OUT, `${tag}-confirm.png`) });
    await dialog.getByRole("button", { name: c.keep }).click();
    log({ tag, step: "cancel keeps route", route: (await page.getByTestId("route-name").textContent())?.slice(0, 4), progress: await progress(page) });

    await r2.getByRole("button", { name: c.use }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: c.sw }).click();
    await page.waitForFunction(() => document.querySelector('[data-testid="route-name"]')?.textContent?.includes("R2"));
    log({ tag, step: "after switching to R2", progress: await progress(page) });
    await page.screenshot({ path: path.join(OUT, `${tag}-r2.png`) });
    await page.getByRole("article", { name: "R1", exact: true }).getByRole("button", { name: c.use }).click();
    await page.waitForFunction(() => document.querySelector('[data-testid="route-name"]')?.textContent?.includes("R1 ·"));
    log({ tag, step: "back on R1", before, progress: await progress(page) });
    await page.screenshot({ path: path.join(OUT, `${tag}-r1.png`), fullPage: true });
    // Review 1 (stale route): partner B switches to R2 while A's page still shows R1 with progress.
    const partnerContext = await browser.newContext({ viewport, hasTouch: name === "390" });
    await partnerContext.addCookies([{ name: "vlc_partner_session", value: marlena, url: BASE }, { name: "vlc_lang", value: lang, url: BASE }]);
    await partnerContext.addInitScript((l) => localStorage.setItem("vlc_lang_pref", l), lang);
    const partner = await partnerContext.newPage();
    await partner.clock.setFixedTime(new Date("2026-11-03T09:00:00+01:00"));
    await partner.goto(`${BASE}/?tab=road-trip`);
    await partner.getByTestId("trip-header").waitFor();
    await partner.locator('button[aria-expanded="false"]').filter({ hasText: /compar|porówn/i }).first().click();
    await partner.getByRole("article", { name: "R2", exact: true }).getByRole("button", { name: c.use }).click();
    await partner.getByRole("alertdialog").getByRole("button", { name: c.sw }).click();
    await partner.waitForFunction(() => document.querySelector('[data-testid="route-name"]')?.textContent?.includes("R2"));
    await partnerContext.close();
    await page.getByRole("article", { name: "R1B", exact: true }).getByRole("button", { name: c.use }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: c.sw }).click();
    const alert = page.getByRole("alert").filter({ hasText: c.changed });
    await alert.waitFor();
    log({ tag, step: "stale switch rejected", alert: (await alert.textContent())?.slice(0, 80), storedRoute: await storedRoute() });
    await page.screenshot({ path: path.join(OUT, `${tag}-stale.png`) });
    log({ tag, step: "console errors", errors });
    await context.close();
  }
}
await browser.close();
await resetCheckins();
fs.writeFileSync(path.join(process.cwd(), ".scratch/roadmap-trip-planner/evidence/41-11/real-run-results.json"), JSON.stringify(results, null, 2));

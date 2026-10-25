// Real-run driver for #41.10. Usage: node real-run.mjs  (dev server on :3004, local data/properties.db)
import { chromium } from "@playwright/test";
import { createClient } from "@libsql/client";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";

const BASE = "http://localhost:3004";
const OUT = path.resolve(".scratch/roadmap-trip-planner/evidence/41-10");
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter((l) => l.includes("=")).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
if (process.env.TURSO_DATABASE_URL || env.TURSO_DATABASE_URL) throw new Error("TURSO_DATABASE_URL must be unset");
const cookie = `Patryk.${crypto.createHmac("sha256", env.SESSION_SECRET).update("Patryk").digest("hex")}`;
const db = createClient({ url: "file:data/properties.db" });
const log = [];
const note = (s) => { log.push(s); console.log(s); };
const MIN_TOUCH_PX = 44;

async function setFitted(isFitted) {
  await db.execute({ sql: "UPDATE relocation_profile SET roof_box_fitted = ?, roof_bars_kg = 5, roof_box_empty_kg = 15", args: [isFitted ? 1 : 0] });
}

async function measure(page, label, locator) {
  const box = await locator.first().boundingBox();
  const ok = box && box.height >= MIN_TOUCH_PX - 0.5 && box.width >= MIN_TOUCH_PX - 0.5;
  note(`  touch-target ${label}: ${box ? `${Math.round(box.width)}x${Math.round(box.height)}` : "n/a"} ${ok ? "OK" : "BELOW 44"}`);
}

const CARGO_TAB = /Logistyka i Bagaż|Cargo Logistics|Ładunek|Cargo/i;

async function selectCargoTab(page) {
  const tab = page.locator("button[role='tab']").filter({ hasText: CARGO_TAB }).first();
  await tab.waitFor();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    await tab.click();
    if ((await tab.getAttribute("aria-selected")) === "true") break;
    await page.waitForTimeout(750);
  }
  await page.waitForSelector("text=/Total Inventory|Całość ładunku/", { timeout: 15000 });
}

async function openCargo(page) {
  await page.goto(BASE + "/");
  await page.waitForLoadState("networkidle");
  await selectCargoTab(page);
}

async function addBox(page, { title, number, weight, placement }) {
  await page.getByRole("button", { name: /Dodaj Karton|Add Cargo Box/i }).first().click();
  await page.locator("input[name='title']").fill(title);
  await page.locator("input[name='boxNumber']").fill(number);
  await page.locator("select[name='channel']").selectOption("Car Trunk");
  if (placement) await page.locator("select[name='placement']").selectOption(placement);
  await page.locator("input[name='weightKg']").fill(String(weight));
  await measure(page, "placement select", page.locator("select[name='placement']"));
  await measure(page, "weight input", page.locator("input[name='weightKg']"));
  const save = page.locator("form").getByRole("button", { name: /Zapisz|Save/i }).first();
  await measure(page, "form save", save);
  await save.click();
  await page.waitForSelector(`text=${title}`);
}

async function run(viewport, lang) {
  const tag = `${viewport.width}-${lang}`;
  note(`\n## ${viewport.width}x${viewport.height} ${lang.toUpperCase()}`);
  await db.execute("DELETE FROM cargo_boxes WHERE title LIKE 'RR %'");
  await setFitted(true);
  const browser = await chromium.launch();
  const context = await browser.newContext({ viewport });
  await context.addCookies([{ name: "vlc_partner_session", value: cookie, url: BASE }]);
  await context.addInitScript((l) => localStorage.setItem("vlc_lang_pref", l), lang);
  const page = await context.newPage();
  const errors = [];
  page.on("console", (m) => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", (e) => errors.push(String(e)));
  let addAction;
  page.on("request", (r) => { if (r.method() === "POST" && r.headers()["next-action"] && /roof_box/.test(r.postData() || "")) addAction = { headers: r.headers(), body: r.postData() }; });

  await openCargo(page);
  const gauge = page.getByTestId("roof-box-gauge");
  note(`roof gauge visible (fitted): ${await gauge.isVisible()}; capacity aria-valuemax=${await gauge.getByRole("progressbar").getAttribute("aria-valuemax")}`);
  await page.screenshot({ path: `${OUT}/${tag}-1-capacity.png`, fullPage: true });

  await addBox(page, { title: "RR Duffel", number: "RR-1", weight: 8 });
  note(`added trunk box; roof contents before move: ${(await gauge.innerText()).split("\n").filter((l) => /kg/.test(l))[0]}`);
  await page.getByText("RR Duffel").first().click();
  await page.locator("select[name='placement']").selectOption("roof_box");
  await page.locator("form").getByRole("button", { name: /Zapisz|Save/i }).first().click();
  await page.waitForFunction(() => /8 kg \/ 55 kg/.test(document.querySelector("[data-testid='roof-box-gauge']")?.textContent || ""));
  note(`moved box to roof box -> ${(await gauge.innerText()).split("\n").filter((l) => /kg/.test(l))[0]}`);
  await page.screenshot({ path: `${OUT}/${tag}-2-moved.png`, fullPage: true });

  await addBox(page, { title: "RR Skis", number: "RR-2", weight: 60, placement: "roof_box" });
  const text = await gauge.innerText();
  note(`over-capacity warning present: ${/over its 55 kg capacity|przekracza pojemność 55 kg/.test(text)}; heavy warning present: ${/Keep heavy items low|Ciężkie rzeczy trzymaj nisko/.test(text)}`);
  note(`gauge text: ${text.replace(/\n+/g, " | ")}`);
  await page.screenshot({ path: `${OUT}/${tag}-3-warnings.png`, fullPage: true });

  const settingsBtn = page.getByRole("button", { name: /Settings|Ustawienia/i }).filter({ visible: true }).first();
  if (await settingsBtn.count()) {
    await measure(page, "settings button", settingsBtn);
    await settingsBtn.click();
  } else {
    const palette = page.getByRole("button", { name: /Global search|Szukaj|wyszukiw/i }).filter({ visible: true }).first();
    await measure(page, "command palette trigger (mobile route to Settings)", palette);
    await palette.click();
    await page.getByText(/Profile Settings & Target Move Date|Ustawienia/i).filter({ visible: true }).first().click();
  }
  await page.getByRole("button", { name: /Vehicle|Samoch/i }).first().click();
  await measure(page, "roof bars input", page.locator("#roof-bars-kg"));
  await page.locator("#roof-bars-kg").fill("10");
  await page.locator("#roof-box-empty-kg").fill("20");
  await page.screenshot({ path: `${OUT}/${tag}-4-settings.png`, fullPage: true });
  const saveProfile = page.getByRole("button", { name: /Save Changes|Zapisz Zmiany/i }).last();
  await measure(page, "save profile", saveProfile);
  await saveProfile.click();
  await page.waitForFunction(() => /\/ 45 kg/.test(document.querySelector("[data-testid='roof-box-gauge']")?.textContent || ""), null, { timeout: 15000 }).catch(() => {});
  await page.keyboard.press("Escape");
  note(`after editing bars 10 / box 20 -> ${(await gauge.innerText()).split("\n").filter((l) => /kg/.test(l))[0]}`);
  await page.screenshot({ path: `${OUT}/${tag}-5-capacity-changed.png`, fullPage: true });
  await db.execute("UPDATE relocation_profile SET roof_bars_kg = 5, roof_box_empty_kg = 15");

  await setFitted(false);
  await page.reload();
  await page.waitForLoadState("networkidle");
  await selectCargoTab(page);
  await page.waitForSelector("text=RR Skis");
  const orphanText = await gauge.isVisible() ? await gauge.innerText() : "";
  note(`un-fitted with roof items: progressbar shown=${await gauge.getByRole("progressbar").count()}; not-fitted warning=${/no roof box is fitted|nie jest zamontowany/.test(orphanText)}`);
  await page.screenshot({ path: `${OUT}/${tag}-6-unfitted-orphans.png`, fullPage: true });

  if (addAction) {
    const replay = addAction.body.replace(/RR Skis/g, "Rejected Skis");
    const result = await page.evaluate(async ({ headers, body }) => {
      const res = await fetch("/", { method: "POST", headers: { "next-action": headers["next-action"], "content-type": headers["content-type"], accept: headers.accept }, body });
      return (await res.text()).slice(0, 400);
    }, { headers: addAction.headers, body: replay });
    const rows = (await db.execute("SELECT COUNT(*) AS n FROM cargo_boxes WHERE title LIKE 'Rejected%'")).rows[0].n;
    note(`direct addCargoBoxAction replay (roof_box, un-fitted) response: ${result.replace(/\s+/g, " ")}`);
    note(`rows inserted by replay: ${rows}`);
  } else note("could not capture add action request");

  await db.execute("DELETE FROM cargo_boxes WHERE title LIKE 'RR %'");
  await page.reload();
  await page.waitForLoadState("networkidle");
  await selectCargoTab(page);
  note(`un-fitted, no roof items: roof UI count=${await gauge.count()}`);
  await page.getByRole("button", { name: /Dodaj Karton|Add Cargo Box/i }).first().click();
  note(`placement options (un-fitted): ${(await page.locator("select[name='placement'] option").allInnerTexts()).join(" / ")}`);
  await page.screenshot({ path: `${OUT}/${tag}-7-unfitted-no-roof-ui.png`, fullPage: true });

  note(`console/page errors: ${errors.length}${errors.length ? " -> " + errors.join(" || ") : ""}`);
  await browser.close();
}

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }]) {
  for (const lang of ["en", "pl"]) await run(viewport, lang);
}
await db.execute("DELETE FROM cargo_boxes WHERE title LIKE 'Rejected%' OR title LIKE 'RR %'");
await setFitted(true);
fs.writeFileSync(`${OUT}/real-run-output.txt`, log.join("\n") + "\n");

// Unchanged-foundation smoke: signed session cookie (secret read from the git-ignored .env.local, never printed), both viewports, console errors.
import { chromium } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
const secret = fs.readFileSync(".env.local", "utf8").split(/\r?\n/).find(l => l.startsWith("SESSION_SECRET=")).slice("SESSION_SECRET=".length).replace(/^"|"$/g, "");
const cookie = `Patryk.${crypto.createHmac("sha256", secret).update("Patryk").digest("hex")}`;
const out = ".scratch/roadmap-trip-planner/evidence/41-2";
const browser = await chromium.launch();
for (const [name, width, height] of [["desktop", 1440, 900], ["mobile", 390, 844]]) {
  const context = await browser.newContext({ viewport: { width, height } });
  await context.addCookies([{ name: "vlc_partner_session", value: cookie, url: "http://localhost:3042" }]);
  const page = await context.newPage();
  const errors = [];
  const pageErrors = [];
  page.on("console", m => { if (m.type() === "error") errors.push(m.text()); });
  page.on("pageerror", e => pageErrors.push(String(e)));
  const response = await page.goto("http://localhost:3042/", { waitUntil: "networkidle" });
  await page.screenshot({ path: `${out}/round5-smoke-${name}.png` });
  console.log(name, width + "x" + height, "status", response.status(), "url", page.url(), "title", await page.title(), "consoleErrors", errors.length, errors.slice(0, 3), "pageErrors", pageErrors.length, pageErrors.slice(0, 3));
  await context.close();
}
await browser.close();

import { chromium, expect } from "@playwright/test";
import { createHmac } from "node:crypto";
import { writeFileSync } from "node:fs";
process.loadEnvFile(".env.local");
if (process.env.TURSO_DATABASE_URL) throw new Error("Remote database is forbidden");
const folder = ".scratch/roadmap-trip-planner/evidence/41-3";
const errors: string[] = [];
const browser = await chromium.launch();
const context = await browser.newContext({ baseURL: "http://localhost:3002", viewport: { width: 1440, height: 900 } });
const page = await context.newPage();
page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
page.on("pageerror", error => errors.push(error.message));
async function session(partner: "Patryk" | "Marlena") {
  const signature = createHmac("sha256", process.env.SESSION_SECRET!).update(partner).digest("hex");
  await context.addCookies([{ name: "vlc_partner_session", value: `${partner}.${signature}`, url: "http://localhost:3002", httpOnly: true, sameSite: "Lax" }]);
  await page.goto("/");
  await expect(page.locator("header")).toBeVisible();
}
await session("Patryk");
console.log((await page.getByRole("button").allTextContents()).slice(0, 25));
await page.screenshot({ path: `${folder}/desktop-initial.png`, fullPage: true });
console.log("Live page ready", await page.title());
await browser.close();
writeFileSync(`${folder}/live-errors.json`, JSON.stringify(errors));

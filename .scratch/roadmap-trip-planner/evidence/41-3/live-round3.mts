import { chromium } from "@playwright/test";
import { createHmac } from "node:crypto";
process.loadEnvFile(".env.local");
if (process.env.TURSO_DATABASE_URL) throw new Error("remote forbidden");
const errors: string[] = [];
const browser = await chromium.launch();
for (const [name, viewport] of [["desktop", { width: 1440, height: 900 }], ["mobile", { width: 390, height: 844 }]] as const) {
  const context = await browser.newContext({ baseURL: "http://localhost:3002", viewport });
  const sig = createHmac("sha256", process.env.SESSION_SECRET!).update("Patryk").digest("hex");
  await context.addCookies([{ name: "vlc_partner_session", value: `Patryk.${sig}`, url: "http://localhost:3002", httpOnly: true, sameSite: "Lax" }]);
  const page = await context.newPage();
  page.on("console", m => { if (m.type() === "error") errors.push(`${name}: ${m.text()}`); });
  page.on("pageerror", e => errors.push(`${name}: ${e.message}`));
  const res = await page.goto("/");
  await page.locator("header").waitFor();
  console.log(name, res?.status());
}
console.log("errors:", errors.length, errors);
await browser.close();

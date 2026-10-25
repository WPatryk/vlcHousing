import { chromium } from "@playwright/test";
import crypto from "node:crypto";
import fs from "node:fs";
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter(l => l.includes("=")).map(l => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1).replace(/^"|"$/g, "")]));
const cookie = `Patryk.${crypto.createHmac("sha256", env.SESSION_SECRET).update("Patryk").digest("hex")}`;
const b = await chromium.launch();
for (const lang of ["en", "pl"]) {
  const ctx = await b.newContext(); await ctx.addCookies([{ name: "vlc_partner_session", value: cookie, url: "http://localhost:3003" }]);
  await ctx.addInitScript(l => localStorage.setItem("vlc_lang_pref", l), lang);
  const p = await ctx.newPage(); await p.goto("http://localhost:3003/?tab=warsaw-handover", { waitUntil: "networkidle" }); await p.waitForTimeout(800);
  console.log(lang, "|", /Klucze, Chipy i Piloty|Stany Liczników/.test(await p.innerText("body")) ? "Polish heading present" : "", /Utility Meter Readings|Handover Keys/.test(await p.innerText("body")) ? "English heading present" : "");
}
await b.close();

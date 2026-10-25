import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { chromium, expect } from "@playwright/test";
import { db, client } from "@/db";
import { tripPlan } from "@/db/schema";
import { readTripSettings } from "@/db/trip_persistence";
import { computeSavedTrip } from "@/lib/calculators/trip_settings";

const evidence = path.resolve(".scratch/roadmap-trip-planner/evidence/41-4");
const env = Object.fromEntries(fs.readFileSync(".env.local", "utf8").split(/\r?\n/).filter(line => line.includes("=")).map(line => { const at=line.indexOf("="); return [line.slice(0,at),line.slice(at+1).replace(/^["']|["']$/g, "")]; }));
if (process.env.TURSO_DATABASE_URL || env.TURSO_DATABASE_URL) throw new Error("Remote database forbidden");
async function main() {
 const browser = await chromium.launch({ headless: true });
 const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
 const signature = crypto.createHmac("sha256", env.SESSION_SECRET).update("Patryk").digest("hex");
 await context.addCookies([{ name:"vlc_partner_session", value:`Patryk.${signature}`, url:"http://localhost:3001", httpOnly:true, sameSite:"Lax" }]);
 const page = await context.newPage();
 const errors: string[] = [];
 page.on("pageerror", error => errors.push(String(error)));
 page.on("console", message => { if(message.type()==="error") errors.push(message.text()); });
 const observations: unknown[] = [];
 try {
  for (const width of [1440,390]) {
   await page.setViewportSize({ width, height: width===1440 ? 900 : 844 });
   for (const language of ["en","pl"]) {
    await page.goto("http://localhost:3001/?tab=road-trip");
    await page.getByTestId("route-budget").waitFor();
    const languageButton = page.locator('header [aria-label="Language selection"]').getByRole("button",{name: language==="en" ? /EN/ : /PL/});
    await languageButton.click();
    await expect(languageButton).toHaveAttribute("aria-pressed","true");
    await expect(page.getByTestId("route-budget")).toHaveText("€862.46");
    await expect(page.getByTestId("remaining-budget")).toContainText("€862.46");
    await expect(page.getByTestId("active-route-km")).toContainText("2,767 km");
    await expect(page.locator("body")).not.toContainText(/2,650|662[.,]33/);
    const touched: {name:string;width:number;height:number}[]=[];
    async function measure(locator: ReturnType<typeof page.getByRole>, name: string) {
      const bounds=await locator.boundingBox(); if(!bounds) throw new Error(`Missing ${name}`);
      touched.push({name,width:bounds.width,height:bounds.height});
      expect(bounds.width).toBeGreaterThanOrEqual(44); expect(bounds.height).toBeGreaterThanOrEqual(44);
    }
    await measure(languageButton,"language");
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({path:path.join(evidence,`${width}-${language}-header.png`)});
    if(width===390) {
      const more = page.getByRole("button",{name:"Open more workspaces"}); await measure(more,"mobile drawer trigger"); await more.click();
      const route=page.getByRole("button",{name:/Road Trip|Trasa Samochodowa|Trasa Autem/});
      await expect(route).toContainText("2,767 km"); await measure(route,"mobile road trip");
      await page.screenshot({path:path.join(evidence,`${width}-${language}-nav.png`)}); await route.click();
    }
    const tolls = page.getByRole("button",{name:/^Tolls/}); await tolls.scrollIntoViewIfNeeded(); await measure(tolls,"tolls tab"); await tolls.click();
    const save = page.getByRole("button",{name:"Log Toll"}); await measure(save,"save receipt");
    await save.click();
    await expect(page.getByText("Route live proof receipt",{exact:true})).toHaveCount(0);
    const name=page.getByPlaceholder("Highway section (e.g. A36 Mulhouse)");
    const amount=page.getByPlaceholder("Amount €");
    await measure(name,"receipt location"); await measure(amount,"receipt amount");
    await name.fill("Route live proof receipt"); await amount.fill("100");
    await Promise.all([page.waitForResponse(response=>response.request().method()==="POST"&&response.status()===200),save.click()]);
    const overview=page.getByRole("button",{name:"Overview",exact:true}); await measure(overview,"overview tab"); await overview.click();
    await expect(page.getByTestId("remaining-budget")).toContainText("€762.46");
    await page.getByTestId("route-budget").scrollIntoViewIfNeeded();
    await page.screenshot({path:path.join(evidence,`${width}-${language}-receipt.png`)});
    await page.reload(); await expect(page.getByTestId("remaining-budget")).toContainText("€762.46");
    observations.push({width,height:width===1440?900:844,language,budget:await page.getByTestId("route-budget").innerText(),remainingAfterReload:await page.getByTestId("remaining-budget").innerText(),header:await page.getByTestId("active-route-km").innerText(),touched,blankReceiptRejected:true});
    await page.getByRole("button",{name:/^Tolls/}).click();
    const remove=page.getByText("Route live proof receipt",{exact:true}).locator("xpath=ancestor::div[contains(@class, 'p-3.5')]").getByTitle("Remove toll");
    await measure(remove,"delete receipt");
    await Promise.all([page.waitForResponse(response=>response.request().method()==="POST"&&response.status()===200),remove.click()]);
   }
  }
  const original = await db.query.tripPlan.findFirst();
  if(!original) throw new Error("Missing trip");
  try {
    const updated=computeSavedTrip({...readTripSettings(original),activeRouteId:"R3"},[]);
    await db.update(tripPlan).set({...updated,pinnedAnchors:updated.pinnedAnchors.join(",")});
    await page.goto("http://localhost:3001/?tab=road-trip");
    await page.getByTestId("route-budget").waitFor();
    observations.push({savedRoute:"R3",header:await page.getByTestId("active-route-km").innerText(),budget:await page.getByTestId("route-budget").innerText()});
    await page.screenshot({path:path.join(evidence,"390-pl-r3.png")});
  } finally { await db.update(tripPlan).set(original); }
  expect(errors).toEqual([]);
  fs.writeFileSync(path.join(evidence,"live-observations.json"),JSON.stringify({observations,consoleAndPageErrors:errors},null,2));
  console.log(JSON.stringify({scenarios:observations.length,consoleAndPageErrors:errors}));
 } finally { await browser.close(); client.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});

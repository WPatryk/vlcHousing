const { chromium, expect } = require('@playwright/test');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const evidence = path.resolve('.scratch/roadmap-trip-planner/evidence/41-6a');
const envText = fs.readFileSync('.env.local', 'utf8');
assert(!process.env.TURSO_DATABASE_URL && !envText.includes('TURSO_DATABASE_URL'));
const pinLine = envText.split(/\r?\n/).find(line => line.startsWith('APP_PIN_PATRYK='));
const pin = pinLine.slice(pinLine.indexOf('=') + 1).trim().replace(/^['"]|['"]$/g, '');
const BASE = 'http://localhost:3001';
const MIN_TOUCH_PX = 44;
async function main() {
  const browser = await chromium.launch({headless:true});
  const results = [];
  try {
    for (const width of [1440,390]) for (const lang of ['en','pl']) {
      const height = width === 1440 ? 900 : 844;
      const context = await browser.newContext({viewport:{width,height}});
      await context.addCookies([{name:'vlc_lang',value:lang,url:BASE}]);
      await context.addInitScript(value=>localStorage.setItem('vlc_lang_pref',value),lang);
      const page = await context.newPage();
      const errors = [];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('console',message=>{if(message.type()==='error') errors.push(message.text());});
      const touched = [];
      async function touch(locator,label) {
        await locator.scrollIntoViewIfNeeded();
        const rect = await locator.boundingBox();
        assert(rect && rect.width >= MIN_TOUCH_PX && rect.height >= MIN_TOUCH_PX,`${label} must be at least 44px`);
        touched.push({label,width:rect.width,height:rect.height});
        await locator.click();
      }
      async function enterPin(value) {
        for (const digit of value) await touch(page.getByRole('button',{name:digit,exact:true}),'keypad');
        await expect(page.locator('input[name="pin"]')).toHaveValue(value);
        await touch(page.getByRole('button',{name:'Unlock Relocation Hub'}),'unlock');
      }
      await page.goto(BASE+'/login');
      await page.locator('button[aria-label="0"]').waitFor();
      if (width === 1440 && lang === 'en') {
        await enterPin(pin === '0000' ? '9999' : '0000');
        await expect(page.getByText(/Incorrect PIN code/)).toBeVisible();
        await touch(page.getByRole('button',{name:'C',exact:true}),'clear keypad');
      }
      await enterPin(pin);
      await page.waitForURL(BASE+'/');
      const roadPattern = /Route A Transit|Trasa Samochodowa A|Road Trip|Trasa Autem/i;
      const drawerRect = width === 390 ? await page.getByRole('button',{name:'Open more workspaces'}).boundingBox() : null;
      await touch(page.locator('button[role="tab"]').filter({hasText:roadPattern}).first(),`${width === 390 ? 'mobile' : 'desktop'} road trip tab`);
      await expect(page.getByText(/2,767 km|2767 km/).first()).toBeVisible();
      const body = await page.locator('body').innerText();
      assert(body.includes(lang === 'en' ? 'Road Trip' : 'Trasa'), 'localized workspace text');
      await page.screenshot({path:path.join(evidence,`smoke-${lang}-${width}.png`),fullPage:true});
      assert.equal(errors.length,0,JSON.stringify(errors));
      results.push({viewport:{width,height},lang,routeKm:'2767',errors,drawerRect,touchedControls:touched,rejection:width===1440&&lang==='en'?'incorrect PIN rejected':'covered by desktop EN',result:'PASS'});
      await context.close();
    }
    fs.writeFileSync(path.join(evidence,'smoke-results.json'),JSON.stringify(results,null,2));
    console.log(JSON.stringify(results,null,2));
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error.message);process.exitCode=1;});


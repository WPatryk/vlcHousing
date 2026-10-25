import fs from 'node:fs';
import {chromium} from '@playwright/test';
const root='D:/workspace/vlcHousing/worktrees/41-1-route-catalog';
const pin=fs.readFileSync(`${root}/.env.local`,'utf8').match(/^APP_PIN_PATRYK\s*=\s*["']?([^\r\n"']+)/m)[1];
const browser=await chromium.launch();
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[];
page.on('pageerror',e=>errors.push(e.message));
page.on('console',m=>{if(m.type()==='error') errors.push(m.text());});
try{
  await page.goto('http://localhost:3001');
  await page.waitForTimeout(2000);
  for(const digit of pin) await page.getByRole('button',{name:digit,exact:true}).click();
  await page.getByRole('button',{name:'Unlock Relocation Hub'}).click();
  await page.getByRole('tablist',{name:'Workspaces'}).waitFor();
  await page.getByRole('button',{name:'Settings',exact:true}).click();
  await page.getByRole('dialog').getByText('2,650 km',{exact:true}).waitFor();
  await page.getByRole('button',{name:'Close settings',exact:true}).click();
  await page.goto('http://localhost:3001/?tab=road-trip');
  await page.getByText(/\/ 2,650 km/).first().waitFor();
  const result={baseCommit:'e27ead6',source:'git archive e27ead6, unmodified application snapshot',errors};
  fs.writeFileSync(`${root}/.scratch/roadmap-trip-planner/evidence/41-1/baseline-browser.json`,JSON.stringify(result,null,2));
  console.log(JSON.stringify(result,null,2));
}finally{await browser.close();}

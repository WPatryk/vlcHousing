const { LegacyESLint } = require('eslint/use-at-your-own-risk');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
(async () => {
 const changed = execFileSync('git',['diff','--name-only'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(p=>/\.[jt]sx?$/.test(p));
 const added = ['src/db/trip_persistence.ts','src/db/trip_migration.ts','src/lib/calculators/trip_settings.ts','src/lib/actions/trip_validation.ts','src/lib/TripAnchorContext.tsx'];
 const eslint = new LegacyESLint({ overrideConfig: { rules: { complexity: ['error', 1] } } });
 const key = m => (m.message.match(/(Function|Async function|Method|Arrow function)( '[^']+')?/)||[''])[0];
 const num = m => Number(m.message.match(/complexity of (\d+)/)[1]);
 const report = async (src, p) => {
  const [r] = await eslint.lintText(src, { filePath: p });
  return r.messages.filter(m=>m.ruleId==='complexity').map(m=>({k:key(m), n:num(m), line:m.line}));
 };
 const out=[];
 for (const p of [...changed, ...added]) {
  const after = await report(fs.readFileSync(p,'utf8'), p);
  let before=[];
  if (!added.includes(p)) before = await report(execFileSync('git',['show','4f9f626:'+p],{encoding:'utf8'}), p);
  const used=new Set();
  for (const a of after) {
   if (a.n<=10 && !before.some(b=>b.k===a.k&&b.n!==a.n)) { if(!before.some(b=>b.k===a.k)) continue; }
   const bi = before.findIndex((b,i)=>!used.has(i)&&b.k===a.k&&(a.k.includes("'")));
   const b = bi>=0?before[bi]:null; if(bi>=0) used.add(bi);
   if (a.n>10 || (b && b.n!==a.n)) out.push(`${p}:${a.line} ${a.k} base=${b?b.n:'(new/anon)'} after=${a.n}`);
  }
 }
 console.log(out.join('\n'));
})();

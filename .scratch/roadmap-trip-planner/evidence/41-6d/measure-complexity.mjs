import { LegacyESLint } from 'eslint/use-at-your-own-risk';
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
const files = ['src/lib/calculators/transit_hotels.ts','src/components/transit/TransitHotelVaultCard.tsx','src/components/transit/TransitHotelPassModal.tsx'];
const eslint = new LegacyESLint({ overrideConfig: { rules: { complexity: ['warn', 0] } } });
const report = [];
for (const file of files) {
  for (const version of ['base','final']) {
    const source = version === 'base' ? execFileSync('git',['show',`cdb65fe:${file}`],{cwd:process.cwd(),encoding:'utf8'}) : readFileSync(file,'utf8');
    const [result] = await eslint.lintText(source,{filePath:file});
    report.push({file,version,functions:result.messages.filter(message=>message.ruleId==='complexity').map(message=>({line:message.line,message:message.message}))});
  }
}
writeFileSync('.scratch/roadmap-trip-planner/evidence/41-6d/complexity-details.json',JSON.stringify(report,null,2));
for(const result of report) console.log(result.file,result.version, Math.max(...result.functions.map(item=>Number(item.message.match(/complexity of (\d+)/)[1]))));

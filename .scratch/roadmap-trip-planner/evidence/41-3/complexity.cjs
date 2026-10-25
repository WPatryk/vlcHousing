const { LegacyESLint } = require('eslint/use-at-your-own-risk');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
(async () => {
 const files = execFileSync('git',['diff','--name-only'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(p=>/\.[jt]sx?$/.test(p));
 const eslint = new LegacyESLint({ overrideConfig: { rules: { complexity: ['error', 10] } } });
 const results=await eslint.lintFiles([...files,'src/db/trip_persistence.ts','src/db/trip_migration.ts','src/lib/calculators/trip_settings.ts','src/lib/actions/trip_validation.ts']);
 for(const r of results) for(const m of r.messages.filter(m=>m.ruleId==='complexity')) console.log(`${r.filePath}:${m.line}: ${m.message}`);
})();

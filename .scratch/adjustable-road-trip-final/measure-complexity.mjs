import { loadESLint } from 'eslint';
import { execFileSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
const ESLint = await loadESLint({ useFlatConfig: false });
const eslint = new ESLint({ overrideConfig: { rules: { complexity: ['warn', 0] } } });
const files = execFileSync('git',['diff','--name-only'],{encoding:'utf8'}).split(/\r?\n/).filter(f=>/\.(ts|tsx)$/.test(f) && !f.includes('.test.'));
files.push('src/db/trip_version.ts','src/components/transit/TripWriteFeedback.tsx');
const reports = [];
for (const file of files) {
 const current = (await eslint.lintFiles([file]))[0];
 let base = null;
 try { base = (await eslint.lintText(execFileSync('git',['show',`HEAD:${file}`],{encoding:'utf8'}), {filePath:file}))[0]; } catch {}
 reports.push({file, before:base?.messages.filter(m=>m.ruleId==='complexity'),after:current.messages.filter(m=>m.ruleId==='complexity')});
}
writeFileSync('.scratch/adjustable-road-trip-final/evidence/66/complexity.json',JSON.stringify(reports,null,2));
console.log(JSON.stringify(reports.flatMap(r=>r.after.filter(m=>/complexity of (1[1-9]|[2-9]\d)/.test(m.message)).map(m=>({file:r.file,line:m.line,message:m.message}))),null,2));
const testFiles = execFileSync('git',['diff','--name-only'],{encoding:'utf8'}).split(/\r?\n/).filter(f=>/\.test\.(ts|tsx)$/.test(f) || /^e2e\/.+\.ts$/.test(f));
testFiles.push('src/db/complete_trip_save.test.ts','e2e/complete_trip_save.spec.ts','src/components/CommandCenterApp.test.tsx');
const testReports = [];
for (const file of testFiles) {
 const current = (await eslint.lintFiles([file]))[0];
 let before = null;
 try { before = (await eslint.lintText(execFileSync('git',['show',`HEAD:${file}`],{encoding:'utf8',stdio:['ignore','pipe','ignore']}),{filePath:file}))[0]; } catch {}
 testReports.push({file,before:before?.messages.filter(m=>m.ruleId==='complexity'),after:current.messages.filter(m=>m.ruleId==='complexity')});
}
writeFileSync('.scratch/adjustable-road-trip-final/evidence/66/complexity-tests.json',JSON.stringify(testReports,null,2));

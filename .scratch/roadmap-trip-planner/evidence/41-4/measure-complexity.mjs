import { execFileSync } from "node:child_process";
import fs from "node:fs";
import { loadESLint } from "eslint";
const ESLint = await loadESLint({ useFlatConfig: false });
const eslint = new ESLint({ ignore: false, useEslintrc: true, overrideConfig: { rules: { complexity: ["error", 0] } } });
const files = execFileSync("git", ["diff", "--name-only", "e8ae6d9"], {encoding:"utf8"}).trim().split("\n").filter(p=>/\.tsx?$/.test(p));
const report=[];
for (const file of files) {
 const lintPath=file.startsWith(".scratch/") ? "src/complexity_evidence.ts" : file;
 let base="";try { base=execFileSync("git",["show",`e8ae6d9:${file}`],{encoding:"utf8",stdio:["ignore","pipe","ignore"]}); } catch {}
 const before=base ? (await eslint.lintText(base,{filePath:lintPath}))[0].messages.filter(m=>m.ruleId==="complexity") : [];
 const after=(await eslint.lintText(fs.readFileSync(file,"utf8"),{filePath:lintPath}))[0].messages.filter(m=>m.ruleId==="complexity");
 report.push({file,before:before.map(m=>({line:m.line,message:m.message})),after:after.map(m=>({line:m.line,message:m.message}))});
}
fs.writeFileSync(new URL("complexity.json",import.meta.url),JSON.stringify(report,null,2));
for(const f of report) for(const stage of ["before","after"]) for(const m of f[stage]) if(Number(m.message.match(/complexity of (\d+)/)[1])>10) console.log(f.file,stage,m.line,m.message);

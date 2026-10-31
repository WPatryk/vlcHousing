const { loadESLint } = require('eslint');
const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
(async () => {
 const ESLint = await loadESLint({useFlatConfig:false});
 const linter = new ESLint({overrideConfig:{rules:{complexity:['warn',0]}}});
 const files = execFileSync('git',['diff','--name-only'],{encoding:'utf8'}).trim().split(/\r?\n/).filter(p=>/\.(ts|tsx)$/.test(p)&&!p.includes('test')&&!p.startsWith('e2e/'));
 const result = [];
 for(const file of files) {
   const before = execFileSync('git',['show',`HEAD:${file}`],{encoding:'utf8'});
   for(const [stage,code] of [['before',before],['after',fs.readFileSync(file,'utf8')]]) {
     const [report] = await linter.lintText(code,{filePath:file});
     result.push({file,stage,functions:report.messages.filter(x=>x.ruleId==='complexity').map(x=>({line:x.line,message:x.message}))});
   }
 }
 fs.writeFileSync('.scratch/plain-language-en-pl/evidence/80/repair-claude-1/complexity-final.json',JSON.stringify(result,null,2));
 for (const r of result) console.log(r.file,r.stage,r.functions.filter(x=>Number(x.message.match(/complexity of (\d+)/)?.[1])>10));
})();

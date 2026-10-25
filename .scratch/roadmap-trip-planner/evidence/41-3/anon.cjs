const { LegacyESLint } = require('eslint/use-at-your-own-risk');
const { execFileSync } = require('node:child_process');
const fs=require('node:fs');
(async()=>{const e=new LegacyESLint({overrideConfig:{rules:{complexity:['error',10]}}});
for(const p of process.argv.slice(2)){for(const [lab,src] of [['base',execFileSync('git',['show','4f9f626:'+p],{encoding:'utf8'})],['now',fs.readFileSync(p,'utf8')]]){
const [r]=await e.lintText(src,{filePath:p});console.log(p,lab,r.messages.filter(m=>m.ruleId==='complexity').map(m=>m.line+':'+m.message.match(/complexity of (\d+)/)[1]).join(' '));}}})();

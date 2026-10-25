const fs=require('node:fs');
(async()=>{
const url='https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@300..800&family=JetBrains+Mono:wght@400..700&family=Newsreader:ital,wght@0,400..700;1,400..700&display=swap';
const css=await (await fetch(url,{headers:{'User-Agent':'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/104.0.0.0 Safari/537.36'}})).text();
fs.writeFileSync('.scratch/roadmap-trip-planner/evidence/41-6c/google-fonts.css',css);
let records=[];
for (const block of css.split('/* ')) {
 const subset=block.split(' */')[0];
 if(!['latin','latin-ext'].includes(subset))continue;
 const family=block.match(/font-family: '([^']+)'/)[1].replaceAll(' ','');
 const style=block.match(/font-style: ([^;]+)/)[1];
 const source=block.match(/url\(([^)]+)\)/)[1];
 const file=`${family}-${style}-${subset}.woff2`;
 fs.writeFileSync('src/app/fonts/'+file,Buffer.from(await (await fetch(source)).arrayBuffer()));
 records.push({file,source,subset,style});
}
fs.writeFileSync('.scratch/roadmap-trip-planner/evidence/41-6c/font-sources.json',JSON.stringify({url,records},null,2));
console.log(records);
})();

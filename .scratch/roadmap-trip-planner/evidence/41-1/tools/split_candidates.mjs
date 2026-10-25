import fs from 'node:fs';
const root='D:/workspace/vlcHousing/worktrees/41-1-route-catalog';
const folder=`${root}/.scratch/roadmap-trip-planner/evidence/41-1/tools`;
const raw=JSON.parse(fs.readFileSync(`${folder}/route_data_refined.json`,'utf8'));
const candidates=[
  ['pl-warszawa','pl-wroclaw','pl-sieradz',[51.60,18.73]],
  ['pl-warszawa','pl-poznan','pl-konin',[52.2236,18.2511]],
  ['fr-beaune','fr-clermont-ferrand','fr-paray-le-monial',[46.46,4.12]],
];
const distance=(a,b)=>Math.hypot(a[0]-b[0],(a[1]-b[1])*Math.cos(a[0]*Math.PI/180));
for(const [from,to,id,nominal] of candidates){
  const s=raw.segments.find(s=>s.from===from&&s.to===to);
  const line=s.polyline;
  let index=1;
  for(let i=1;i<line.length-1;i++) if(distance(line[i],nominal)<distance(line[index],nominal)) index=i;
  raw.nodes[id]=line[index];
  const lengths=line.slice(1).map((p,i)=>distance(p,line[i]));
  const ratio=lengths.slice(0,index).reduce((a,b)=>a+b,0)/lengths.reduce((a,b)=>a+b,0);
  const first={...s,to:id,polyline:line.slice(0,index+1)};
  const second={...s,from:id,polyline:line.slice(index)};
  for(const field of ['osrmKm','valhallaKm','osrmMin','valhallaMin']){
    first[field]=+(s[field]*ratio).toFixed(1);
    second[field]=+(s[field]-first[field]).toFixed(1);
  }
  // Keep the original segment as audit evidence; the catalog uses the two slices.
  raw.segments.push(first,second);
}
fs.writeFileSync(`${folder}/route_data_catalog.json`,JSON.stringify(raw,null,1));

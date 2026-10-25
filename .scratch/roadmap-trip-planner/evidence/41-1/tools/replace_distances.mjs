import fs from 'node:fs';
const root='D:/workspace/vlcHousing/worktrees/41-1-route-catalog';
function edit(path, transform, imports=[]){
  const absolute=`${root}/${path}`;
  let text=transform(fs.readFileSync(absolute,'utf8'));
  if(imports.length){
    const statement=`import { ${imports.join(', ')} } from "@/lib/routes/route_catalog";\n`;
    text=text.startsWith('"use client";')?text.replace('"use client";','"use client";\n\n'+statement):statement+'\n'+text;
  }
  fs.writeFileSync(absolute,text);
}
for(const [file,name] of [['transit_execution','ROUTE_A_TOTAL_KM'],['driving_transit_costs','ROUTE_A_DISTANCE_KM'],['transit_expense_log','ROUTE_A_DEFAULT_TOTAL_KM']]){
  edit(`src/lib/calculators/${file}.ts`,s=>s.replace(new RegExp(`export const ${name} = 2650;\\r?\\n`),'').replaceAll(name,'DEFAULT_ROUTE_TOTAL_KM').replace('Implements Route A (2,650 km corridor)','Uses the default Route Catalog distance with legacy Route A costs').replace('totalDistanceKm = DEFAULT_ROUTE_TOTAL_KM','totalDistanceKm = DEFAULT_ROUTE_TOTAL_KM'),['DEFAULT_ROUTE_TOTAL_KM']);
}
const labelOnly=[
  'src/components/CommandCenterApp.tsx','src/components/layout/MobileNav.tsx',
  'src/components/wizard/SettingsModal.tsx','src/components/wizard/SetupWizardModal.tsx',
  'src/components/workspaces/MissionControlWorkspace.tsx',
  'src/components/transit/RoadTripEmergencyPrintView.tsx','src/components/transit/TransitPocketCardPrintView.tsx',
  'src/lib/search/command_palette_index.ts','src/lib/pwa/service_worker_config.ts','src/lib/export/master_dossier.ts',
  'src/lib/i18n/translations.ts',
];
for(const file of labelOnly){
  edit(file,s=>{
    // Convert only string literals containing the distance into template literals.
    s=s.replace(/"([^"\r\n]*(?:2,650|2 650|2650) km[^"\r\n]*)"/g,(_,value)=>'`'+value.replace(/(?:2,650|2 650|2650) km/g,'${DEFAULT_ROUTE_DISTANCE_LABEL}')+'`');
    // Bare JSX text uses an expression, preserving surrounding text and existing markup.
    return s.replace(/2,650 km/g,'{DEFAULT_ROUTE_DISTANCE_LABEL}');
  },['DEFAULT_ROUTE_DISTANCE_LABEL']);
}
edit('src/components/workspaces/RoadTripWorkspace.tsx',s=>s.replace('2,650 km','{DEFAULT_ROUTE_DISTANCE_LABEL}').replace('totalKm={2650}','totalKm={DEFAULT_ROUTE_TOTAL_KM}'),['DEFAULT_ROUTE_DISTANCE_LABEL','DEFAULT_ROUTE_TOTAL_KM']);
edit('src/components/transit/RoadsideBreakdownProtocolsCard.tsx',s=>s.replace('2,650 km','{DEFAULT_ROUTE_DISTANCE_LABEL}').replace('max="2650"','max={DEFAULT_ROUTE_TOTAL_KM}'),['DEFAULT_ROUTE_DISTANCE_LABEL','DEFAULT_ROUTE_TOTAL_KM']);
edit('src/components/transit/TransitExpenseLogCard.tsx',s=>s.replace('totalRouteKm: 2650','totalRouteKm: DEFAULT_ROUTE_TOTAL_KM'),['DEFAULT_ROUTE_TOTAL_KM']);
edit('src/components/transit/TransitPackingCard.tsx',s=>s.replace('totalKm = 2650','totalKm = DEFAULT_ROUTE_TOTAL_KM'),['DEFAULT_ROUTE_TOTAL_KM']);
edit('src/components/maps/RouteAMap.tsx',s=>s.replace('"Final Destination (2,650 km)"','`Final Destination (${DEFAULT_ROUTE_DISTANCE_LABEL})`').replace('"Interaktywna Mapa Trasy A (2,650 km • 4 Dni Podróży)"','`Interaktywna Mapa Trasy A (${DEFAULT_ROUTE_DISTANCE_LABEL} • 4 Dni Podróży)`').replace('"Interactive Route A Transit Map (2,650 km • 4-Day European Transit)"','`Interactive Route A Transit Map (${DEFAULT_ROUTE_DISTANCE_LABEL} • 4-Day European Transit)`'),['DEFAULT_ROUTE_DISTANCE_LABEL']);
edit('src/lib/calculators/road_emergency_protocols.ts',s=>s.replace('distanceAlongRouteKm: 2650','distanceAlongRouteKm: DEFAULT_ROUTE_TOTAL_KM').replace('along the 2,650 km corridor','along the default Route Catalog corridor'),['DEFAULT_ROUTE_TOTAL_KM']);
// Destination distance metadata changes; intermediate waypoint/corridor coordinates stay owned by #41.8.
edit('src/lib/maps/route_map_data.ts',s=>s.replace('distanceFromStartKm: 2650','distanceFromStartKm: DEFAULT_ROUTE_TOTAL_KM'),['DEFAULT_ROUTE_TOTAL_KM']);
for(const file of ['driving_transit_costs','transit_checklist','transit_expense_log']){
  edit(`src/lib/calculators/${file}.test.ts`,s=>s.replaceAll('2650','DEFAULT_ROUTE_TOTAL_KM').replace('canonical 2,650 km Route A','default catalog route'),['DEFAULT_ROUTE_TOTAL_KM']);
}

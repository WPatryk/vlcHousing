import fs from 'node:fs';
const root = 'D:/workspace/vlcHousing/worktrees/41-1-route-catalog';
const folder = `${root}/.scratch/roadmap-trip-planner/evidence/41-1/tools`;
const raw = JSON.parse(fs.readFileSync(`${folder}/route_data_raw.json`, 'utf8'));
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
async function json(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    try { const response = await fetch(url); if (response.ok) return await response.json(); } catch {}
    await pause(1000);
  }
  throw new Error(`Routing request failed: ${url}`);
}
for (const segment of raw.segments) {
  const points = [raw.nodes[segment.from], raw.nodes[segment.to]];
  // Force the agreed S8 corridor through Rawa Mazowiecka, rather than the A2/A1 shortcut.
  if (segment.from === 'pl-warszawa' && segment.to === 'pl-wroclaw') points.splice(1, 0, [51.77, 20.26], [51.60, 18.73]);
  // Preserve the agreed RCEA approach to Clermont; a direct route can choose Lyon.
  if (segment.from === 'fr-beaune') points.splice(1, 0, [46.78, 4.85], [46.48, 3.98], [46.57, 3.33]);
  const coord = points.map(([lat, lng]) => `${lng},${lat}`).join(';');
  const osrm = await json(`https://router.project-osrm.org/route/v1/driving/${coord}?overview=full&geometries=geojson&steps=true`);
  if (osrm.code !== 'Ok') throw new Error(osrm.code);
  const route = osrm.routes[0];
  const locations = points.map(([lat, lon]) => ({lat, lon}));
  const val = await json(`https://valhalla1.openstreetmap.de/route?json=${encodeURIComponent(JSON.stringify({locations, costing:'auto', units:'kilometers'}))}`);
  segment.osrmKm = +(route.distance / 1000).toFixed(1);
  segment.osrmMin = Math.round(route.duration / 60);
  segment.valhallaKm = +val.trip.summary.length.toFixed(1);
  segment.valhallaMin = Math.round(val.trip.summary.time / 60);
  const line = route.geometry.coordinates.map(([lng, lat]) => [lat,lng]);
  // Retain a vertex every 5 km approximately, plus both endpoints. Full response retained separately.
  segment.polyline = [line[0]];
  let accumulatedKm = 0;
  for (let i=1; i<line.length; i++) {
    accumulatedKm += Math.hypot(line[i][0]-line[i-1][0], (line[i][1]-line[i-1][1])*Math.cos(line[i][0]*Math.PI/180))*111.32;
    if (accumulatedKm >= 5) { segment.polyline.push(line[i]); accumulatedKm=0; }
  }
  segment.polyline.push(line.at(-1));
  segment.observedRoadRefs = [...new Set(route.legs.flatMap(leg=>leg.steps.map(step=>step.ref).filter(Boolean)))];
  console.log(`${segment.from}>${segment.to}: OSRM ${segment.osrmKm}, Valhalla ${segment.valhallaKm}; ${segment.observedRoadRefs.join(' / ')}`);
  fs.writeFileSync(`${folder}/route_data_refined.json`, JSON.stringify(raw,null,1));
  await pause(250);
}

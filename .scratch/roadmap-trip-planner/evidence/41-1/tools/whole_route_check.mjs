// Independent whole-route check: routes each of the 8 composed routes in ONE request per engine with only a few
// corridor waypoints (not every node), so the result is not a re-sum of the per-segment numbers.
import fs from "node:fs";

const raw = JSON.parse(fs.readFileSync("route_data_raw.json", "utf8"));
const N = raw.nodes;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const legs = {
  PL_S8_A4: ["pl-warszawa", "pl-de-zgorzelec-gorlitz", "de-hermsdorfer-kreuz"],
  PL_A2: ["pl-warszawa", "pl-de-swiecko-frankfurt-oder", "de-dreieck-potsdam", "de-hermsdorfer-kreuz"],
};
const bodies = {
  R1: ["de-nuernberg", "de-fr-neuenburg-chalampe", "fr-besancon", "fr-lyon", "fr-orange", "fr-es-le-perthus", "es-valencia"],
  R1B: ["de-nuernberg", "de-saarbruecken", "fr-nancy", "fr-dijon", "fr-lyon", "fr-orange", "fr-es-le-perthus", "es-valencia"],
  R2: ["de-nuernberg", "de-fr-neuenburg-chalampe", "fr-besancon", "fr-beaune", "fr-clermont-ferrand", "fr-millau", "fr-beziers", "fr-es-le-perthus", "es-valencia"],
  R3: ["de-nuernberg", "de-ch-basel-weil", "ch-bern", "ch-geneve", "fr-bourg-en-bresse", "fr-lyon", "fr-orange", "fr-es-le-perthus", "es-valencia"],
};
async function getJson(url) {
  for (let i = 0; i < 5; i++) {
    try { const r = await fetch(url); if (r.ok) return await r.json(); } catch {}
    await sleep(1500 * (i + 1));
  }
  throw new Error("fetch failed");
}
const out = {};
for (const [lid, leg] of Object.entries(legs)) {
  for (const [rid, body] of Object.entries(bodies)) {
    const ids = [...leg, ...body];
    const pts = ids.map((i) => N[i]);
    const c = pts.map(([la, lo]) => `${lo},${la}`).join(";");
    const o = await getJson(`https://router.project-osrm.org/route/v1/driving/${c}?overview=false`);
    // Valhalla (public instance) caps a request at 1500 km: route the first and second half separately and add them.
    const mid = Math.floor(pts.length / 2);
    const half = async (part) => {
      const loc = part.map(([lat, lon], i) => ({ lat, lon, type: i === 0 || i === part.length - 1 ? "break" : "through" }));
      const j = await getJson(`https://valhalla1.openstreetmap.de/route?json=${encodeURIComponent(JSON.stringify({ locations: loc, costing: "auto", units: "kilometers" }))}`);
      return j.trip.summary;
    };
    const h1 = await half(pts.slice(0, mid + 1)), h2 = await half(pts.slice(mid));
    const v = { trip: { summary: { length: h1.length + h2.length, time: h1.time + h2.time } } };
    const osrmKm = o.routes[0].distance / 1000, valKm = v.trip.summary.length;
    out[`${rid}/${lid}`] = { osrmKm: +osrmKm.toFixed(1), valhallaKm: +valKm.toFixed(1), meanKm: +((osrmKm + valKm) / 2).toFixed(1), osrmH: +(o.routes[0].duration / 3600).toFixed(1), valhallaH: +(v.trip.summary.time / 3600).toFixed(1) };
    console.log(rid, lid, out[`${rid}/${lid}`]);
    await sleep(900);
  }
}
fs.writeFileSync("whole_route_check.json", JSON.stringify(out, null, 1));

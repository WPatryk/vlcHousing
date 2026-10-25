// Reverse-geocodes points sampled every ~1.5 km along each French part of the simplified segment polylines
// with geo.api.gouv.fr, to list communes crossed (input for the Loi Montagne check).
import fs from "node:fs";
const raw = JSON.parse(fs.readFileSync("route_data_raw.json", "utf8"));
const R = 6371, rad = (d) => (d * Math.PI) / 180;
const hav = ([a1, o1], [a2, o2]) => { const dA = rad(a2 - a1), dO = rad(o2 - o1); const x = Math.sin(dA / 2) ** 2 + Math.cos(rad(a1)) * Math.cos(rad(a2)) * Math.sin(dO / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(x)); };
const frSegs = raw.segments.filter((s) => /^(fr-|de-fr|ch-fr)/.test(s.from) || /^fr-/.test(s.to));
const out = {};
const cache = new Map();
async function lookup(lat, lng) {
  const key = lat.toFixed(3) + "," + lng.toFixed(3);
  if (cache.has(key)) return cache.get(key);
  for (let i = 0; i < 4; i++) {
    try {
      const r = await fetch(`https://geo.api.gouv.fr/communes?lat=${lat}&lon=${lng}&fields=nom,code,codeDepartement&format=json`);
      if (r.ok) { const j = await r.json(); const v = j[0] ? `${j[0].nom}|${j[0].codeDepartement}|${j[0].code}` : null; cache.set(key, v); return v; }
    } catch {}
    await new Promise((r) => setTimeout(r, 800));
  }
  cache.set(key, null); return null;
}
for (const s of frSegs) {
  const set = new Map();
  for (let i = 1; i < s.polyline.length; i++) {
    const a = s.polyline[i - 1], b = s.polyline[i];
    const n = Math.max(1, Math.ceil(hav(a, b) / 1.5));
    for (let k = 0; k <= n; k++) {
      const p = [a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n];
      const c = await lookup(p[0], p[1]);
      if (c) set.set(c, (set.get(c) ?? 0) + 1);
    }
  }
  out[`${s.from}>${s.to}`] = [...set.keys()];
  console.log(s.from, ">", s.to, set.size);
}
fs.writeFileSync("communes_by_segment.json", JSON.stringify(out, null, 1));

// Usage: node build_route_data.mjs <outDir>
// 1) Places nodes: hard nodes are routed to exactly, others are snapped onto the OSRM through-route of their chain.
// 2) Routes every chain again with all nodes as waypoints -> per-segment km/min/geometry from OSRM legs.
// 3) Cross-checks every segment with Valhalla (valhalla1.openstreetmap.de).
// Output: route_data_raw.json
import fs from "node:fs";
import { nodes, chains, roads } from "./route_def.mjs";

const OUT = process.argv[2] ?? ".";
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const R = 6371;
const rad = (d) => (d * Math.PI) / 180;
const hav = ([a1, o1], [a2, o2]) => {
  const dA = rad(a2 - a1), dO = rad(o2 - o1);
  const x = Math.sin(dA / 2) ** 2 + Math.cos(rad(a1)) * Math.cos(rad(a2)) * Math.sin(dO / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(x));
};
async function getJson(url, tries = 6) {
  for (let i = 0; i < tries; i++) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch {}
    await sleep(1500 * (i + 1));
  }
  throw new Error("fetch failed " + url.slice(0, 120));
}
async function osrm(points, steps = false) {
  const c = points.map(([la, lo]) => `${lo},${la}`).join(";");
  const j = await getJson(`https://router.project-osrm.org/route/v1/driving/${c}?overview=full&geometries=geojson&steps=${steps}`);
  if (j.code !== "Ok") throw new Error("osrm " + j.code);
  const r = j.routes[0];
  return { r, line: r.geometry.coordinates.map(([lo, la]) => [la, lo]), snapped: j.waypoints.map((w) => [w.location[1], w.location[0]]) };
}
async function valhalla(points) {
  const locations = points.map(([lat, lon], i) => ({ lat, lon, type: i === 0 || i === points.length - 1 ? "break" : "through" }));
  const j = await getJson(`https://valhalla1.openstreetmap.de/route?json=${encodeURIComponent(JSON.stringify({ locations, costing: "auto", units: "kilometers" }))}`);
  return { km: j.trip.summary.length, min: j.trip.summary.time / 60 };
}
const nearestIdx = (line, p, from = 0) => {
  let b = [1e9, -1];
  for (let i = from; i < line.length; i++) {
    const d = hav(p, line[i]);
    if (d < b[0]) b = [d, i];
  }
  return b;
};
function simplify(line, tolKm = 0.35, maxGapKm = 20) {
  const keep = new Set([0, line.length - 1]);
  const lat0 = line[0][0];
  const xy = line.map(([la, lo]) => [lo * Math.cos(rad(lat0)) * 111.32, la * 110.57]);
  const stack = [[0, line.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    let md = 0, mi = -1;
    for (let i = a + 1; i < b; i++) {
      const [x, y] = xy[i], [x1, y1] = xy[a], [x2, y2] = xy[b];
      const L = Math.hypot(x2 - x1, y2 - y1) || 1e-9;
      const d = Math.abs((y2 - y1) * x - (x2 - x1) * y + x2 * y1 - y2 * x1) / L;
      if (d > md) { md = d; mi = i; }
    }
    if (md > tolKm) { keep.add(mi); stack.push([a, mi], [mi, b]); }
  }
  const idx = [...keep].sort((a, b) => a - b);
  const out = [idx[0]];
  for (let k = 1; k < idx.length; k++) {
    let acc = 0;
    for (let i = out[out.length - 1] + 1; i <= idx[k]; i++) {
      acc += hav(line[i - 1], line[i]);
      if (acc > maxGapKm && i < idx[k]) { out.push(i); acc = 0; }
    }
    out.push(idx[k]);
  }
  return out.map((i) => [+line[i][0].toFixed(5), +line[i][1].toFixed(5)]);
}

const placed = {}; // id -> [lat,lng]
const segments = {}; // "a>b" -> segment
const snapReport = [];
for (const chain of chains) {
  const items = chain.items;
  // pass 1: skeleton route through hard nodes, already placed nodes and vias
  const skeleton = items.map((it) => {
    if (typeof it !== "string") return { via: it.via };
    const anchored = nodes[it].hard || placed[it] || (chain.hardEnd && it === items.at(-1));
    return anchored ? { id: it, ll: placed[it] ?? nodes[it].ll } : { id: it, soft: true };
  });
  const p1 = await osrm(skeleton.filter((s) => !s.soft).map((s) => s.ll ?? s.via));
  let wp = 0, cursor = 0;
  for (const s of skeleton) {
    if (s.soft) {
      const [d, i] = nearestIdx(p1.line, nodes[s.id].ll, cursor);
      placed[s.id] = [+p1.line[i][0].toFixed(5), +p1.line[i][1].toFixed(5)];
      snapReport.push(`${chain.id}: ${s.id} snapped ${d.toFixed(1)} km from nominal`);
      cursor = i;
      continue;
    }
    const sn = p1.snapped[wp++];
    cursor = nearestIdx(p1.line, sn, cursor)[1];
    if (s.id && !placed[s.id]) placed[s.id] = [+sn[0].toFixed(5), +sn[1].toFixed(5)];
  }
  // pass 2: all nodes + vias as waypoints, per-leg numbers
  const seq = items.map((it) => (typeof it === "string" ? { id: it, ll: placed[it] } : { via: it.via, ll: it.via }));
  const p2 = await osrm(seq.map((s) => s.ll), true);
  let acc = { km: 0, min: 0, line: [], vias: [] }, last = null;
  p2.r.legs.forEach((leg, li) => {
    const a = seq[li], b = seq[li + 1];
    if (a.id && !last) last = a.id;
    acc.km += leg.distance / 1000;
    acc.min += leg.duration / 60;
    for (const st of leg.steps) acc.line.push(...st.geometry.coordinates.map(([lo, la]) => [la, lo]));
    if (b.via) acc.vias.push(b.via);
    if (!b.id) return;
    const key = `${last}>${b.id}`;
    if (!segments[key]) segments[key] = { from: last, to: b.id, roads: roads[key], osrmKm: +acc.km.toFixed(1), osrmMin: Math.round(acc.min), line: acc.line, vias: acc.vias };
    last = b.id;
    acc = { km: 0, min: 0, line: [], vias: [] };
  });
  console.log(chain.id, "ok", (p2.r.distance / 1000).toFixed(1), "km");
  await sleep(500);
}
const out = [];
for (const [key, s] of Object.entries(segments)) {
  const v = await valhalla([placed[s.from], ...s.vias, placed[s.to]]);
  await sleep(900);
  const poly = simplify(s.line);
  out.push({ from: s.from, to: s.to, roads: s.roads, osrmKm: s.osrmKm, osrmMin: s.osrmMin, valhallaKm: +v.km.toFixed(1), valhallaMin: Math.round(v.min), polyline: poly, rawPoints: s.line.length });
  console.log(key, s.osrmKm, v.km.toFixed(1), s.osrmMin, Math.round(v.min), "pts", poly.length);
}
console.log(snapReport.join("\n"));
fs.writeFileSync(`${OUT}/route_data_raw.json`, JSON.stringify({ nodes: placed, segments: out }, null, 1));

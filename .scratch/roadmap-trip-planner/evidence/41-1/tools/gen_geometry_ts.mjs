// Usage: node gen_geometry_ts.mjs route_data_raw.json ../../../../../src/lib/routes/route_geometry.ts
// Turns the raw two-engine routing output into the committed offline geometry module.
// roadKm / typicalMinutes = mean of OSRM and Valhalla (rounded), polyline = simplified OSRM geometry.
import fs from "node:fs";

const [, , inFile, outFile] = process.argv;
const raw = JSON.parse(fs.readFileSync(inFile, "utf8"));
const seg = raw.segments
  .map((s) => ({
    key: `${s.from}>${s.to}`,
    roadKm: +(((s.osrmKm + s.valhallaKm) / 2)).toFixed(1),
    typicalMinutes: Math.round((s.osrmMin + s.valhallaMin) / 2),
    osrmKm: s.osrmKm,
    valhallaKm: s.valhallaKm,
    roads: s.from === "ch-bern" ? ["A1"] : s.from === "fr-beaune" || s.from === "fr-paray-le-monial" ? ["A6", "N80", "N70", "N79", "A79", "N7", "A71"] : s.roads,
    polyline: s.polyline.map(([la, lo]) => [+la.toFixed(4), +lo.toFixed(4)]),
  }));

const lines = [];
lines.push("/**");
lines.push(" * GENERATED from route_data_catalog.json by evidence/41-1/tools/gen_geometry_ts.mjs. Do not edit by hand.");
lines.push(" * Offline road geometry for the Route Catalog. Each segment: roadKm and typicalMinutes are the mean of two open routing engines");
lines.push(" * (OSRM, Valhalla; both stored for audit), polyline is sampled OSRM geometry approximately every 5 km.");
lines.push(" * Overnight subdivisions allocate the observed parent distance/time by sampled polyline length; they are estimates.");
lines.push(" * Cross-check and method: docs/research/route-alternatives-2026.md.");
lines.push(" */");
lines.push("");
lines.push("export interface SegmentGeometry {");
lines.push("  roadKm: number;");
lines.push("  typicalMinutes: number;");
lines.push("  osrmKm: number;");
lines.push("  valhallaKm: number;");
lines.push("  roads: string[];");
lines.push("  polyline: [number, number][];");
lines.push("}");
lines.push("");
lines.push("/** Node coordinates [lat, lng], snapped onto the routed road network. */");
lines.push("export const NODE_COORDS: Record<string, [number, number]> = {");
for (const [id, ll] of Object.entries(raw.nodes)) lines.push(`  "${id}": [${ll[0].toFixed(4)}, ${ll[1].toFixed(4)}],`);
lines.push("};");
lines.push("");
lines.push('/** Key format: "<fromNodeId>><toNodeId>". */');
lines.push("export const SEGMENT_GEOMETRY: Record<string, SegmentGeometry> = {");
for (const s of seg) {
  lines.push(`  "${s.key}": {`);
  lines.push(`    roadKm: ${s.roadKm}, typicalMinutes: ${s.typicalMinutes}, osrmKm: ${s.osrmKm}, valhallaKm: ${s.valhallaKm},`);
  lines.push(`    roads: ${JSON.stringify(s.roads)},`);
  lines.push("    polyline: [" + s.polyline.map(([a, b]) => `[${a}, ${b}]`).join(", ") + "],");
  lines.push("  },");
}
lines.push("};");
lines.push("");
fs.writeFileSync(outFile, lines.join("\n"));
console.log("wrote", outFile, seg.length, "segments", seg.reduce((n, s) => n + s.polyline.length, 0), "points");

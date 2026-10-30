// Step 1b: whole-route checks, entry legs and R1B German-leg candidates. Each case is ONE OSRM request with only
// corridor-defining points; Valhalla (1,500 km request cap) is split at the waypoint nearest half the OSRM distance,
// or at the OSRM route's own midpoint when the case has no intermediate waypoint. Output: ../whole.json
import fs from "node:fs";
import path from "node:path";
import { HERE, osrm, valhallaSplit, r1 } from "./lib.mjs";

// Whole-route checks use the unrounded #41.1 node coordinates (route_data_catalog.json): the committed module rounds to
// 4 decimals, which moves fr-dijon 5.8 m onto the northbound A31 carriageway (see probe_dijon2.mjs).
const N = JSON.parse(fs.readFileSync(path.join(HERE, "../../41-1/tools/route_data_catalog.json"), "utf8")).nodes;
const RAWA = [51.77, 20.26];
// Motorway points taken from the discovery route (raw/osrm_discover_de_a72.json), so they snap onto the carriageway.
const A72_ZWICKAU = [50.6842, 12.5903], A70_KULMBACH = [50.0314, 11.4678], A3_WUERZBURG = [49.7549, 9.9092], A81_MOECKMUEHL = [49.4458, 9.5173];
const n = (...ids) => ids.map((id) => (typeof id === "string" ? N[id] : id));
const S8 = n("pl-warszawa", RAWA, "pl-de-zgorzelec-gorlitz", "de-hermsdorfer-kreuz");
const A2 = n("pl-warszawa", "pl-de-swiecko-frankfurt-oder", "de-dreieck-potsdam", "de-hermsdorfer-kreuz");
const S8_OLD = n("pl-warszawa", "pl-de-zgorzelec-gorlitz", "de-hermsdorfer-kreuz"); // the 41.1 sparse leg (allowed A2/A1)
const bodies = {
  R1: n("de-nuernberg", "de-fr-neuenburg-chalampe", "fr-besancon", "fr-lyon", "fr-orange", "fr-es-le-perthus", "es-valencia"),
  R1B: n("de-nuernberg", "de-saarbruecken", "fr-nancy", "fr-dijon", "fr-lyon", "fr-orange", "fr-es-le-perthus", "es-valencia"),
  R2: n("de-nuernberg", "de-fr-neuenburg-chalampe", "fr-besancon", "fr-beaune", "fr-clermont-ferrand", "fr-millau", "fr-beziers", "fr-es-le-perthus", "es-valencia"),
  R3: n("de-nuernberg", "de-ch-basel-weil", "ch-bern", "ch-geneve", "fr-bourg-en-bresse", "fr-lyon", "fr-orange", "fr-es-le-perthus", "es-valencia"),
};
const R1B_FRENCH = n("fr-nancy", "fr-dijon", "fr-lyon", "fr-orange", "fr-es-le-perthus", "es-valencia");
const cases = {};
for (const [rid, body] of Object.entries(bodies)) {
  cases[`${rid}/PL_S8_A4`] = [...S8, ...body];
  cases[`${rid}/PL_A2`] = [...A2, ...body];
  cases[`${rid}/PL_S8_A4_41-1-sparse`] = [...S8_OLD, ...body];
}
cases["FREE/warszawa-valencia"] = n("pl-warszawa", "es-valencia");
cases["FREE/warszawa-rawa-valencia"] = n("pl-warszawa", RAWA, "es-valencia");
cases["GOOGLE-SHAPE/chemnitz-hof-metz"] = n("pl-warszawa", RAWA, A72_ZWICKAU, A70_KULMBACH, "fr-metz", "es-valencia");
cases["R1B-A72/S8"] = n("pl-warszawa", RAWA, "pl-de-zgorzelec-gorlitz", "de-dresden", A72_ZWICKAU, A70_KULMBACH, A3_WUERZBURG, A81_MOECKMUEHL, "de-saarbruecken", ...R1B_FRENCH);
cases["R1B-A72-A9-NUE/S8"] = n("pl-warszawa", RAWA, "pl-de-zgorzelec-gorlitz", "de-dresden", A72_ZWICKAU, "de-nuernberg", "de-saarbruecken", ...R1B_FRENCH);
// German leg candidates, Dresden -> Saarbruecken/Forbach border node
cases["DE-LEG/a-current"] = n("de-dresden", "de-hermsdorfer-kreuz", "de-nuernberg", "de-mannheim", "de-saarbruecken", "de-fr-saarbruecken-forbach");
cases["DE-LEG/b-a72-a70-a3-a81"] = n("de-dresden", A72_ZWICKAU, A70_KULMBACH, A3_WUERZBURG, A81_MOECKMUEHL, "de-saarbruecken", "de-fr-saarbruecken-forbach");
cases["DE-LEG/b2-a72-a9-nuernberg"] = n("de-dresden", A72_ZWICKAU, "de-nuernberg", "de-saarbruecken", "de-fr-saarbruecken-forbach");
cases["DE-LEG/c-free"] = n("de-dresden", "de-fr-saarbruecken-forbach");
cases["DE-LEG/c-free-from-hermsdorf"] = n("de-hermsdorfer-kreuz", "de-fr-saarbruecken-forbach");
cases["DE-LEG/a-from-hermsdorf"] = n("de-hermsdorfer-kreuz", "de-nuernberg", "de-mannheim", "de-saarbruecken", "de-fr-saarbruecken-forbach");
// R1B with the engines' own Hermsdorf -> Saarbruecken choice (A4 -> A5 -> A67/A60 -> A63 -> A6); points from raw/osrm_whole_DE-LEG_c-free.json
const A5_ALSFELD = [50.7433, 9.2899], A63_ALZEY = [49.7519, 8.0867];
cases["R1B-A4-A5-A63/S8"] = n("pl-warszawa", RAWA, "pl-de-zgorzelec-gorlitz", "de-hermsdorfer-kreuz", A5_ALSFELD, A63_ALZEY, "de-saarbruecken", ...R1B_FRENCH);
cases["R1B-A4-A5-A63/A2"] = [...A2, A5_ALSFELD, A63_ALZEY, ...n("de-saarbruecken", ...R1B_FRENCH)];
cases["DE-LEG/d-hermsdorf-a4-a5-a63"] = n("de-hermsdorfer-kreuz", A5_ALSFELD, A63_ALZEY, "de-saarbruecken", "de-fr-saarbruecken-forbach");
cases["DE-LEG/r1-hermsdorf-karlsruhe-current"] = n("de-hermsdorfer-kreuz", "de-nuernberg", "de-karlsruhe");
cases["DE-LEG/r1-hermsdorf-karlsruhe-free"] = n("de-hermsdorfer-kreuz", "de-karlsruhe");
// City-centre node inflation: Lyon node is central Lyon (quais); compare with the engines' own through-route.
cases["NODE/bourg-lyon-orange"] = n("fr-bourg-en-bresse", "fr-lyon", "fr-orange");
cases["NODE/bourg-orange"] = n("fr-bourg-en-bresse", "fr-orange");
cases["NODE/dijon-lyon-orange"] = n("fr-dijon", "fr-lyon", "fr-orange");
cases["NODE/dijon-orange"] = n("fr-dijon", "fr-orange");
cases["NODE/tarragona-valencia-ring"] = n("es-tarragona", [39.5305, -0.4130]);
cases["NODE/beziers-perthus-girona-barcelona"] = n("fr-beziers", "fr-es-le-perthus", "es-girona", "es-barcelona");
cases["NODE/beziers-barcelona"] = n("fr-beziers", "es-barcelona");
// Italian coastal corridor, desk estimate only: Warsaw -> Brno/Vienna -> Ljubljana -> Genoa -> Valencia (city points).
cases["IT/warszawa-ljubljana-genova-valencia"] = n("pl-warszawa", [46.0569, 14.5058], [44.4056, 8.9463], "es-valencia");
// S8 entry composition: Dresden -> Nuremberg via Hermsdorfer Kreuz (catalog) vs the engines' own choice (A72 Chemnitz-Hof, A9).
cases["JCT/dresden-hermsdorf-nuernberg"] = n("de-dresden", "de-hermsdorfer-kreuz", "de-nuernberg");
cases["JCT/dresden-nuernberg-free"] = n("de-dresden", "de-nuernberg");
cases["JCT/dresden-karlsruhe-free"] = n("de-dresden", "de-karlsruhe");
cases["JCT/dresden-hermsdorf-nuernberg-karlsruhe"] = n("de-dresden", "de-hermsdorfer-kreuz", "de-nuernberg", "de-karlsruhe");
// Entry legs alone
cases["LEG/PL_S8_A4"] = S8;
cases["LEG/PL_S8_A4-with-sieradz"] = n("pl-warszawa", RAWA, [51.60, 18.73], "pl-wroclaw", "pl-de-zgorzelec-gorlitz", "de-dresden", "de-hermsdorfer-kreuz");
cases["LEG/PL_A2"] = A2;
cases["LEG/warszawa-wroclaw-rawa-only"] = n("pl-warszawa", RAWA, "pl-wroclaw");
cases["LEG/warszawa-wroclaw-free"] = n("pl-warszawa", "pl-wroclaw");

const only = process.argv[2] ? new RegExp(process.argv[2]) : null;
const outFile = path.join(HERE, "..", "whole.json");
const out = fs.existsSync(outFile) ? JSON.parse(fs.readFileSync(outFile, "utf8")) : {};
for (const [name, pts] of Object.entries(cases)) {
  if (only && !only.test(name)) continue;
  const tag = name.replace(/[^\w-]+/g, "_");
  const o = await osrm(`whole_${tag}`, pts, { full: true });
  const legKm = JSON.parse(fs.readFileSync(path.join(HERE, "..", "raw", `osrm_whole_${tag}.json`), "utf8")).response.routes[0].legs.map((l) => l.distance / 1000);
  let vPts = pts, split = null;
  if (o.km > 1450) {
    // Split at the intermediate waypoint closest to half distance if both halves stay under the cap, else insert the
    // OSRM route's own midpoint (documented bias: Valhalla is then pinned to OSRM's path at that one point).
    const cum = legKm.reduce((a, k) => [...a, a.at(-1) + k], [0]);
    let best = null;
    for (let i = 1; i < pts.length - 1; i++) if (cum[i] < 1450 && o.km - cum[i] < 1450 && (best == null || Math.abs(cum[i] - o.km / 2) < Math.abs(cum[best] - o.km / 2))) best = i;
    if (best != null) split = best;
    else {
      const legIdx = cum.findIndex((c) => c >= o.km / 2) - 1;
      let acc = 0, i = 1;
      for (; i < o.line.length && acc < o.km / 2; i++) acc += Math.hypot(o.line[i][0] - o.line[i - 1][0], (o.line[i][1] - o.line[i - 1][1]) * Math.cos(o.line[i][0] * Math.PI / 180)) * 111.2;
      vPts = [...pts.slice(0, legIdx + 1), o.line[i], ...pts.slice(legIdx + 1)]; split = legIdx + 1;
    }
  }
  const v = await valhallaSplit(`whole_${tag}`, vPts, split);
  out[name] = { osrmKm: r1(o.km), valhallaKm: r1(v.km), meanKm: r1((o.km + v.km) / 2), osrmH: r1(o.min / 60), valhallaH: r1(v.min / 60),
    valhallaSplitAt: split, valhallaInsertedMidpoint: vPts !== pts, points: pts.length, osrmRefs: o.refs.filter((x) => /^(A|S|AP|M|E)\s?-?\d/.test(x)).slice(0, 60) };
  console.log(name, out[name].osrmKm, out[name].valhallaKm, out[name].osrmH, out[name].valhallaH);
  fs.writeFileSync(outFile, JSON.stringify(out, null, 1));
}

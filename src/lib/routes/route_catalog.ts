/** Offline corridors and composition. Research and limitations: docs/research/route-alternatives-2026.md. */
import { NODE_COORDS, SEGMENT_GEOMETRY } from "./route_geometry";
import { A72_NODE_COORDS, A72_GEOMETRY } from "./route_a72_geometry";
import { formatNumber } from "../calculators/currency_converter";
import { FRENCH_ZONE_RULES, FUEL_PRICE_DEFAULTS, GERMAN_WINTER_RULE, SEGMENT_TOLLS, SWISS_VIGNETTE } from "./route_facts";
import { RouteCatalogError, type EntryLegId, type GermanConnection, type RouteDefinition, type RouteId, type RouteNode, type RouteSegment } from "./route_types";

export const DEFAULT_ROUTE_SELECTION = { routeId: "R1", entryLeg: "PL_S8_A4" } as const;
const DISTANCE_DECIMAL_FACTOR = 10;
const GERMAN_CONNECTIONS = new Map<GermanConnection | null, GermanConnection>([["a72", "a72"], ["hermsdorf", "hermsdorf"], [null, "hermsdorf"]]);
// Nominal motorway defaults, not surveyed point limits; Germany's 130 is advisory.
const MOTORWAY_SPEED_KMH = { PL: 140, DE: 130, CH: 120, FR: 130, ES: 120 } as const;
const POLISH_EXPRESSWAY_SPEED_KMH = 120;

const entryNodes: Record<EntryLegId, string[]> = {
  PL_S8_A4: ["pl-warszawa", "pl-sieradz", "pl-wroclaw", "pl-de-zgorzelec-gorlitz", "de-dresden", "de-hermsdorfer-kreuz"],
  PL_A2: ["pl-warszawa", "pl-konin", "pl-poznan", "pl-de-swiecko-frankfurt-oder", "de-dreieck-potsdam", "de-leipzig-kreuz", "de-hermsdorfer-kreuz"],
};
const germanTrunk = ["de-hermsdorfer-kreuz", "de-nuernberg", "de-karlsruhe"];
const frenchApproach = [...germanTrunk, "de-fr-neuenburg-chalampe", "fr-mulhouse", "fr-besancon"];
const spanishTail = ["fr-beziers", "fr-perpignan", "fr-es-le-perthus", "es-girona", "es-barcelona", "es-tarragona", "es-castello", "es-valencia"];
const lyonTail = ["fr-lyon", "fr-orange", ...spanishTail];
const bodyNodes: Record<RouteId, string[]> = {
  R1: [...frenchApproach, "fr-bourg-en-bresse", ...lyonTail],
  R1B: ["de-hermsdorfer-kreuz", "de-nuernberg", "de-mannheim", "de-saarbruecken", "de-fr-saarbruecken-forbach", "fr-metz", "fr-nancy", "fr-dijon", ...lyonTail],
  R2: [...frenchApproach, "fr-beaune", "fr-paray-le-monial", "fr-clermont-ferrand", "fr-millau", ...spanishTail],
  R3: [...germanTrunk, "de-ch-basel-weil", "ch-basel", "ch-bern", "ch-geneve", "ch-fr-geneve-saint-julien", "fr-bourg-en-bresse", ...lyonTail],
};
const routeNames: Record<RouteId, [string, string]> = {
  R1: ["R1 · Rhône motorway corridor", "Easiest motorway route"],
  R1B: ["R1B · Lorraine corridor", "Via Saarbrücken, Metz and Dijon"],
  R2: ["R2 · Massif Central corridor", "Via Clermont-Ferrand and Millau"],
  R3: ["R3 · Swiss corridor", "Via Basel, Bern and Geneva"],
};
const names: Record<string, string> = {
  "de-chemnitz": "Chemnitz (A4 / A72)", "de-hof": "Hof (A72 / A9)",
  "pl-sieradz": "Sieradz", "pl-konin": "Konin", "fr-paray-le-monial": "Paray-le-Monial",
  "pl-warszawa": "Warsaw", "pl-wroclaw": "Wrocław", "pl-poznan": "Poznań",
  "pl-de-zgorzelec-gorlitz": "Zgorzelec / Görlitz", "pl-de-swiecko-frankfurt-oder": "Świecko / Frankfurt (Oder)",
  "de-dresden": "Dresden", "de-dreieck-potsdam": "Dreieck Potsdam", "de-leipzig-kreuz": "Leipzig / Schkeuditzer Kreuz",
  "de-hermsdorfer-kreuz": "Hermsdorfer Kreuz", "de-nuernberg": "Nuremberg", "de-karlsruhe": "Karlsruhe",
  "de-fr-neuenburg-chalampe": "Neuenburg / Chalampé", "fr-mulhouse": "Mulhouse", "fr-besancon": "Besançon",
  "fr-bourg-en-bresse": "Bourg-en-Bresse", "fr-lyon": "Lyon", "de-mannheim": "Mannheim", "de-saarbruecken": "Saarbrücken",
  "de-fr-saarbruecken-forbach": "Saarbrücken / Forbach", "fr-metz": "Metz", "fr-nancy": "Nancy", "fr-dijon": "Dijon",
  "fr-beaune": "Beaune", "fr-clermont-ferrand": "Clermont-Ferrand", "fr-millau": "Millau",
  "de-ch-basel-weil": "Weil am Rhein / Basel", "ch-basel": "Basel", "ch-bern": "Bern", "ch-geneve": "Geneva",
  "ch-fr-geneve-saint-julien": "Geneva / Saint-Julien", "fr-orange": "Orange", "fr-beziers": "Béziers",
  "fr-perpignan": "Perpignan", "fr-es-le-perthus": "Le Perthus / La Jonquera", "es-girona": "Girona",
  "es-barcelona": "Barcelona motorway ring", "es-tarragona": "Tarragona", "es-castello": "Castelló de la Plana", "es-valencia": "Valencia",
};

function node(id: string): RouteNode {
  const [lat, lng] = A72_NODE_COORDS[id] ?? NODE_COORDS[id];
  const country = id.split("-").length > 2 && /^(pl-de|de-fr|de-ch|ch-fr|fr-es)-/.test(id)
    ? id.split("-")[1].toUpperCase() : id.split("-")[0].toUpperCase();
  const kind = id === "pl-warszawa" ? "origin" : id === "es-valencia" ? "destination"
    : /^(pl-de|de-fr|de-ch|ch-fr|fr-es)-/.test(id) ? "border" : "overnight_candidate";
  return { id, name: names[id], country: country as RouteNode["country"], lat, lng, kind,
    ...(kind === "overnight_candidate" || kind === "border" ? { overnight: { notes: "Search business hotels near this corridor town. Confirm secure parking and measured roof-box clearance before booking; no hotel or parking availability is guaranteed." } } : {}) };
}

/** Border nodes name the country entered; allocate a crossing segment's fuel to its origin country. */
function segment(fromNodeId: string, toNodeId: string, routeId: RouteId): RouteSegment {
  const key = `${fromNodeId}>${toNodeId}`;
  const geometry = A72_GEOMETRY[key] ?? SEGMENT_GEOMETRY[key];
  const country = node(fromNodeId).country;
  const seasonalRules = country === "DE" ? [GERMAN_WINTER_RULE] : [];
  const frenchRule = FRENCH_ZONE_RULES[key];
  if (frenchRule) seasonalRules.push(frenchRule);
  // Vienne through fares already cover A9 on the Lyon routes; only R2 needs separate A9 entries.
  const isCoveredByThroughToll = routeId !== "R2" && (fromNodeId === "fr-beziers" || fromNodeId === "fr-perpignan");
  const speedLimitKmh = geometry.roads.includes("S8") ? POLISH_EXPRESSWAY_SPEED_KMH : MOTORWAY_SPEED_KMH[country];
  return { fromNodeId, toNodeId, roadKm: geometry.roadKm, typicalMinutes: geometry.typicalMinutes,
    roads: geometry.roads, speedLimitKmh, fuelPriceEurPerL: FUEL_PRICE_DEFAULTS[country].eurPerL,
    tolls: isCoveredByThroughToll ? [] : SEGMENT_TOLLS[key] ?? [], seasonalRules, polyline: geometry.polyline };
}

/** S8 uses A72; the original Hermsdorf connection remains available for saved history and bookings. A2 is unchanged. */
export function composeRoute(routeId: string, entryLeg: string, germanConnection: GermanConnection | null = "a72"): RouteDefinition {
  const connection = GERMAN_CONNECTIONS.get(germanConnection);
  if (!Object.hasOwn(bodyNodes, routeId)) throw new RouteCatalogError("UNKNOWN_ROUTE", `Unknown route: ${routeId}`);
  if (!Object.hasOwn(entryNodes, entryLeg)) throw new RouteCatalogError("UNKNOWN_ENTRY_LEG", `Unknown entry leg: ${entryLeg}`);
  if (!connection) throw new RouteCatalogError("UNKNOWN_CONNECTION", `Unknown German connection: ${germanConnection}`);
  const id = routeId as RouteId;
  const leg = entryLeg as EntryLegId;
  const ids = leg === "PL_S8_A4" && connection === "a72"
    ? [...entryNodes[leg].slice(0, -1), "de-chemnitz", "de-hof", ...bodyNodes[id].slice(1)]
    : [...entryNodes[leg], ...bodyNodes[id].slice(1)];
  return { id, entryLeg: leg, germanConnection: connection, name: routeNames[id][0], tagline: routeNames[id][1], nodes: ids.map(node),
    segments: ids.slice(1).map((to, index) => segment(ids[index], to, id)),
    vignettes: id === "R3" ? [SWISS_VIGNETTE] : [],
    risks: ["French toll quotes have unresolved gate matches and current tariffs; NaN amounts are unknown, never zero. See the research report.",
      "French seasonal boundaries and temporary weather orders need checking; the A9 border interpretation remains unverified.",
      "National petrol averages assume petrol 95; confirm the actual engine fuel. Loaded height controls lane and garage clearance.",
      ...(id === "R2" ? ["A75 crosses the Massif Central plateau; winter weather and confirmed dated equipment zones apply."] : []),
      ...(id === "R3" ? ["Swiss vignette required; crossing the non-EU customs boundary needs separate household-goods preparation."] : [])] };
}

/** Derive cumulative road distance; origin is zero. A missing node is an error, never a silent zero. */
export function kmFromStart(route: RouteDefinition, nodeId: string): number {
  if (route.nodes[0]?.id === nodeId) return 0;
  let km = 0;
  for (const item of route.segments) {
    km += item.roadKm;
    if (item.toNodeId === nodeId) return Math.round(km * DISTANCE_DECIMAL_FACTOR) / DISTANCE_DECIMAL_FACTOR;
  }
  throw new RouteCatalogError("UNKNOWN_NODE", `Node ${nodeId} is not on route ${route.id}`);
}

export const DEFAULT_ROUTE_TOTAL_KM = Math.round(kmFromStart(composeRoute(DEFAULT_ROUTE_SELECTION.routeId, DEFAULT_ROUTE_SELECTION.entryLeg), "es-valencia"));
export const DEFAULT_ROUTE_DISTANCE_LABEL = `${formatNumber(DEFAULT_ROUTE_TOTAL_KM)} km`;

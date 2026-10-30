/**
 * Route Catalog types: one researched, offline dataset for the Warsaw ➔ Valencia routes (#41.1).
 * Cumulative distance is never stored: it is derived from `RouteSegment.roadKm` (see `kmFromStart`).
 */

export type CountryCode = "PL" | "DE" | "CH" | "FR" | "ES";

export type RouteId = "R1" | "R1B" | "R2" | "R3";

export type EntryLegId = "PL_S8_A4" | "PL_A2";
export type GermanConnection = "a72" | "hermsdorf";

/** How much a researched fact can be trusted. `unverified` facts carry the best-known value plus its secondary source. */
export type Confidence = "verified" | "likely" | "unverified";

export interface RouteNode {
  id: string; // "de-nuernberg", "fr-es-le-perthus"
  name: string;
  /** For `border` nodes: the country being entered. */
  country: CountryCode;
  lat: number;
  lng: number;
  kind: "origin" | "city" | "border" | "fuel" | "overnight_candidate" | "destination";
  overnight?: { notes: string; typicalGarageHeightM?: number };
}

export interface TollItem {
  label: string;
  operator: string;
  /** NaN means no defensible quote exists; reject non-finite money totals instead of treating this as zero. */
  amountEur: number;
  amountOriginal?: number;
  currencyOriginal?: "PLN" | "CHF" | "EUR";
  sourceUrl: string;
  /** ISO date the figure was last checked against `sourceUrl`. */
  verifiedAt: string;
  confidence: Confidence;
  notes?: string;
}

export interface VignetteItem {
  country: CountryCode;
  label: string;
  priceEur: number;
  priceOriginal?: number;
  currencyOriginal?: string;
  validity: string;
  sourceUrl: string;
  verifiedAt: string;
  confidence: Confidence;
}

export interface SeasonalRule {
  id: string;
  /** `dated_zone`: fixed calendar window (France, Loi Montagne). `weather_triggered`: road conditions (Germany, § 2(3a) StVO). */
  kind: "dated_zone" | "weather_triggered";
  country: CountryCode;
  activeFrom?: string; // "11-01" for dated_zone
  activeTo?: string; // "03-31" for dated_zone
  satisfiedBy: Array<"3PMSF_TYRES" | "CHAINS_OR_SOCKS_CARRIED">;
  summary: string; // EN; PL lives in translations
  confidence: Confidence;
  sourceUrl: string;
}

export interface RouteSegment {
  fromNodeId: string;
  toNodeId: string;
  roadKm: number;
  typicalMinutes: number;
  roads: string[]; // ["A4", "A72"]
  speedLimitKmh: number;
  fuelPriceEurPerL: number; // country default (Euro-super 95)
  tolls: TollItem[];
  seasonalRules: SeasonalRule[];
  polyline: [number, number][]; // [lat, lng]; a point at least every ~25 km for map + GPS snapping
}

/** A composed route: entry leg + main body, ready to read. */
export interface RouteDefinition {
  id: RouteId;
  name: string;
  tagline: string; // "Easiest motorway route"
  entryLeg: EntryLegId;
  germanConnection: GermanConnection;
  nodes: RouteNode[];
  segments: RouteSegment[];
  vignettes: VignetteItem[];
  risks: string[];
}

export type RouteCatalogErrorCode = "UNKNOWN_ROUTE" | "UNKNOWN_ENTRY_LEG" | "UNKNOWN_NODE" | "UNKNOWN_CONNECTION";

export class RouteCatalogError extends Error {
  readonly code: RouteCatalogErrorCode;

  constructor(code: RouteCatalogErrorCode, message: string) {
    super(message);
    this.name = "RouteCatalogError";
    this.code = code;
  }
}

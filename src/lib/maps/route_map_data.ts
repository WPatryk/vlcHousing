import { DEFAULT_ROUTE_TOTAL_KM } from "@/lib/routes/route_catalog";

/**
 * Warsaw to Valencia Route A & Valencia Neighborhood Geo & SVG Projection Utilities
 */

export interface GeoCoordinate {
  lat: number;
  lng: number;
}

export interface RouteWaypoint extends GeoCoordinate {
  id: string;
  name: string;
  country: string;
  type: "origin" | "stop" | "destination";
  day?: number;
  distanceFromStartKm?: number;
  segmentDistanceKm?: number;
  driveTime?: string;
  hotelName?: string;
  parkingSecurity?: string;
  tollNote?: string;
}

export interface NeighborhoodPolygon {
  id: string;
  name: string;
  shortName: string;
  district: string;
  avgPricePerSqm: number;
  avgRentPerSqm: number;
  atmosphere: string;
  safetyRating: number;
  centroid: [number, number]; // [x, y] on SVG viewBox
  geoCenter: [number, number]; // [lat, lng]
  polygon: [number, number][]; // [[x, y], ...] on normalized 0-1000 grid
  geoPolygon: [number, number][]; // [[lat, lng], ...]
  highlights: string[];
  color?: string;
}

export interface GeoBoundingBox {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

export const ROUTE_A_WAYPOINTS: RouteWaypoint[] = [
  {
    id: "warsaw",
    name: "Warsaw",
    country: "Poland",
    type: "origin",
    lat: 52.2297,
    lng: 21.0122,
    distanceFromStartKm: 0,
    segmentDistanceKm: 0,
    driveTime: "Start",
    tollNote: "PL A2 Motorway (138 PLN / ~€32)",
    parkingSecurity: "Home departure point",
  },
  {
    id: "nuremberg",
    name: "Nuremberg",
    country: "Germany",
    type: "stop",
    day: 1,
    lat: 49.4521,
    lng: 11.0767,
    distanceFromStartKm: 780,
    segmentDistanceKm: 780,
    driveTime: "7h 45m",
    hotelName: "Hotel Novotel Nuernberg Centre Ville / Schwabach",
    parkingSecurity: "Hotel with private barrier & CCTV underground garage",
    tollNote: "German Autobahns: €0.00 (Toll-Free)",
  },
  {
    id: "valence",
    name: "Valence",
    country: "France",
    type: "stop",
    day: 2,
    lat: 44.9333,
    lng: 4.8917,
    distanceFromStartKm: 1510,
    segmentDistanceKm: 730,
    driveTime: "7h 30m",
    hotelName: "Mercure Valence Sud / Montélimar",
    parkingSecurity: "Hotel with closed perimeter gate & locked night access",
    tollNote: "French Autoroutes (A36, A39, A7): ~€55",
  },
  {
    id: "girona",
    name: "Girona",
    country: "Spain",
    type: "stop",
    day: 3,
    lat: 41.9794,
    lng: 2.8214,
    distanceFromStartKm: 2130,
    segmentDistanceKm: 620,
    driveTime: "6h 15m",
    hotelName: "DoubleTree by Hilton Girona / Costa Brava",
    parkingSecurity: "Monitored underground hotel garage with 24/7 attendant",
    tollNote: "French A9 (~€37) + Spanish AP-7: €0.00 (Toll-Free)",
  },
  {
    id: "valencia",
    name: "Valencia",
    country: "Spain",
    type: "destination",
    day: 4,
    lat: 39.4699,
    lng: -0.3763,
    distanceFromStartKm: DEFAULT_ROUTE_TOTAL_KM,
    segmentDistanceKm: 450,
    driveTime: "4h 30m",
    hotelName: "Target Apartment / Temporary Base",
    parkingSecurity: "Target property garage / private long-term garage",
    tollNote: "Spanish AP-7 (La Jonquera ➔ Valencia): €0.00 (Toll-Free)",
  },
];

/**
 * 35-point driving corridor polyline following actual motorways (PL A2 -> DE A10/A9/A6/A5 -> FR A36/A39/A7/A9 -> ES AP-7)
 */
export const ROUTE_A_CORRIDOR_COORDS: [number, number][] = [
  [52.2297, 21.0122], // Warsaw
  [52.3267, 17.5855], // Września (A2)
  [52.4064, 16.9252], // Poznań (A2)
  [52.3486, 14.5513], // Świecko (Border PL/DE)
  [52.3082, 13.9876], // Fürstenwalde (A12)
  [52.3216, 13.5614], // Schönefelder Kreuz (A10 Ring)
  [51.4872, 12.2747], // Leipzig (A9)
  [50.3644, 11.7584], // Hof (A9)
  [49.5938, 11.0078], // Erlangen (A3)
  [49.4521, 11.0767], // Nuremberg (Night 1 Stop)
  [49.1427, 9.2109],  // Heilbronn (A6)
  [48.9999, 8.4037],  // Karlsruhe (A5)
  [48.5734, 7.7521],  // Strasbourg bypass (A35)
  [47.7508, 7.3359],  // Mulhouse (Border DE/FR)
  [47.6397, 6.8638],  // Belfort (A36)
  [47.2378, 6.0241],  // Besançon (A36)
  [46.7725, 5.3883],  // Lons-le-Saunier (A39)
  [46.2044, 5.2257],  // Bourg-en-Bresse (A40)
  [45.7640, 4.8357],  // Lyon Bypass (A46)
  [44.9333, 4.8917],  // Valence (Night 2 Stop)
  [44.5569, 4.7495],  // Montélimar (A7)
  [44.1384, 4.8055],  // Orange (A7/A9 junction)
  [43.8367, 4.3601],  // Nîmes (A9)
  [43.6108, 3.8767],  // Montpellier (A9)
  [43.1843, 3.0031],  // Narbonne (A9)
  [42.6986, 2.8956],  // Perpignan (A9)
  [42.4637, 2.8628],  // Le Perthus (Border FR/ES)
  [41.9794, 2.8214],  // Girona (Night 3 Stop)
  [41.5421, 2.4445],  // Mataró (AP-7)
  [41.3879, 2.1699],  // Barcelona Bypass (AP-7)
  [41.1189, 1.2445],  // Tarragona (AP-7)
  [40.8252, 0.7937],  // L'Ametlla de Mar (AP-7)
  [39.9864, -0.0513], // Castellón de la Plana (AP-7)
  [39.6800, -0.2789], // Sagunto (AP-7)
  [39.4699, -0.3763], // Valencia Landing (Destination)
];

/**
 * Projects a geographic latitude and longitude into an SVG viewBox coordinate.
 * Uses Mercator-like proportional scaling.
 */
export function projectGeoToSvg(
  lat: number,
  lng: number,
  bounds: GeoBoundingBox,
  width: number,
  height: number,
  padding: number = 40
): { x: number; y: number } {
  const plotWidth = width - padding * 2;
  const plotHeight = height - padding * 2;

  // Normalized (0 to 1)
  const normX = (lng - bounds.minLng) / (bounds.maxLng - bounds.minLng);
  // Latitude is inverted in SVG (higher latitude = smaller Y)
  const normY = (bounds.maxLat - lat) / (bounds.maxLat - bounds.minLat);

  const x = Math.round((padding + normX * plotWidth) * 10) / 10;
  const y = Math.round((padding + normY * plotHeight) * 10) / 10;

  return { x, y };
}

/**
 * Generates an SVG 'd' path string linking waypoints.
 */
export function getRoutePathD(
  waypoints: RouteWaypoint[],
  bounds: GeoBoundingBox,
  width: number,
  height: number,
  padding: number = 40
): string {
  if (waypoints.length === 0) return "";

  return waypoints.reduce((acc, wp, index) => {
    const { x, y } = projectGeoToSvg(wp.lat, wp.lng, bounds, width, height, padding);
    if (index === 0) {
      return `M ${x},${y}`;
    }
    return `${acc} L ${x},${y}`;
  }, "");
}

/**
 * Valencia City Neighborhood Polygons (Normalized to 0-1000 SVG coordinate box & Geo Lat/Lng)
 */
export const VALENCIA_NEIGHBORHOODS: NeighborhoodPolygon[] = [
  {
    id: "ruzafa",
    name: "Ruzafa (L'Eixample)",
    shortName: "Ruzafa",
    district: "Eixample",
    avgPricePerSqm: 2950,
    avgRentPerSqm: 14.5,
    atmosphere: "Trendy, bohemian, vibrant dining & cafe culture, close to Central Park",
    safetyRating: 5,
    centroid: [520, 620],
    geoCenter: [39.4628, -0.3734],
    color: "#38bdf8",
    polygon: [
      [460, 560],
      [580, 560],
      [600, 680],
      [530, 710],
      [450, 650],
    ],
    geoPolygon: [
      [39.4665, -0.3775],
      [39.4662, -0.3685],
      [39.4585, -0.3690],
      [39.4578, -0.3755],
      [39.4620, -0.3790],
    ],
    highlights: [
      "Parc Central (great for dogs)",
      "Mercat de Russafa (fresh produce)",
      "Vibrant cafes & expat-friendly coworking",
      "10 min walk to Estació del Nord",
    ],
  },
  {
    id: "benimaclet",
    name: "Benimaclet",
    shortName: "Benimaclet",
    district: "Benimaclet",
    avgPricePerSqm: 2300,
    avgRentPerSqm: 12.0,
    atmosphere: "Village vibe, youthful, relaxed plazas, direct tram to beach and metro to center",
    safetyRating: 5,
    centroid: [680, 260],
    geoCenter: [39.4865, -0.3610],
    color: "#a855f7",
    polygon: [
      [600, 200],
      [760, 200],
      [780, 320],
      [650, 350],
      [580, 270],
    ],
    geoPolygon: [
      [39.4920, -0.3650],
      [39.4910, -0.3540],
      [39.4820, -0.3570],
      [39.4830, -0.3680],
    ],
    highlights: [
      "Authentic Spanish village feel",
      "Direct Metro line 3 to Airport & Center",
      "Direct Tram line 4 to Malvarrosa Beach",
      "Quiet residential streets & lower rental costs",
    ],
  },
  {
    id: "el-botanic",
    name: "El Botànic (Extramurs)",
    shortName: "El Botànic",
    district: "Extramurs",
    avgPricePerSqm: 2750,
    avgRentPerSqm: 13.5,
    atmosphere: "Historic, adjacent to botanical gardens and Turia park, quiet residential",
    safetyRating: 5,
    centroid: [350, 450],
    geoCenter: [39.4725, -0.3855],
    color: "#10b981",
    polygon: [
      [280, 380],
      [420, 380],
      [430, 520],
      [310, 540],
      [260, 460],
    ],
    geoPolygon: [
      [39.4760, -0.3840],
      [39.4750, -0.3820],
      [39.4690, -0.3850],
      [39.4700, -0.3890],
      [39.4745, -0.3885],
    ],
    highlights: [
      "Direct gate access to Turia riverbed park",
      "Jardí Botànic de la Universitat de València",
      "Torres de Quart medieval towers",
      "Calm family and pet-friendly environment",
    ],
  },
  {
    id: "el-carmen",
    name: "El Carmen (Ciutat Vella)",
    shortName: "El Carmen",
    district: "Ciutat Vella",
    avgPricePerSqm: 3200,
    avgRentPerSqm: 15.0,
    atmosphere: "Historic heart, narrow alleys, vibrant squares, medieval architecture",
    safetyRating: 4,
    centroid: [460, 370],
    geoCenter: [39.4775, -0.3800],
    color: "#f59e0b",
    polygon: [
      [390, 300],
      [530, 300],
      [550, 440],
      [430, 460],
      [370, 380],
    ],
    geoPolygon: [
      [39.4810, -0.3820],
      [39.4800, -0.3750],
      [39.4750, -0.3770],
      [39.4740, -0.3830],
      [39.4780, -0.3850],
    ],
    highlights: [
      "Iconic medieval gates (Torres de Serranos)",
      "Plaça del Tossal & street art",
      "Llotja de la Seda (UNESCO site)",
      "Central Market (Mercat Central)",
    ],
  },
  {
    id: "el-cabanyal",
    name: "El Cabanyal (Poblats Marítims)",
    shortName: "El Cabanyal",
    district: "Poblats Marítims",
    avgPricePerSqm: 2500,
    avgRentPerSqm: 13.0,
    atmosphere: "Fishermen quarter by the sea, tiled facades, trendy bars and fresh seafood",
    safetyRating: 4,
    centroid: [860, 520],
    geoCenter: [39.4680, -0.3290],
    color: "#06b6d4",
    polygon: [
      [800, 460],
      [920, 460],
      [930, 600],
      [820, 600],
    ],
    geoPolygon: [
      [39.4750, -0.3320],
      [39.4740, -0.3240],
      [39.4620, -0.3250],
      [39.4630, -0.3330],
    ],
    highlights: [
      "Walking distance to Las Arenas & Malvarrosa beach",
      "Mercat del Cabanyal",
      "Unique tiled architectural heritage",
      "Direct tram link to university and city center",
    ],
  },
];

/**
 * Geographic path of Jardí del Túria (9 km green riverbed park)
 */
export const TURIA_PARK_GEO: [number, number][] = [
  [39.4820, -0.4050],
  [39.4805, -0.3950],
  [39.4800, -0.3850],
  [39.4780, -0.3750],
  [39.4740, -0.3650],
  [39.4670, -0.3550],
  [39.4580, -0.3450],
  [39.4530, -0.3370],
];

/**
 * Returns SVG path string for a neighborhood polygon.
 */
export function getNeighborhoodPolygonSvg(neighborhood: NeighborhoodPolygon): string {
  if (neighborhood.polygon.length === 0) return "";
  const points = neighborhood.polygon.map(([x, y]) => `${x},${y}`);
  return `M ${points[0]} L ${points.slice(1).join(" L ")} Z`;
}

/**
 * Checks if a property's neighborhood string matches a canonical Valencia neighborhood.
 * Handles Catalan/Spanish spelling variations, accents, district names, and aliases.
 */
export function isPropertyInNeighborhood(
  propNeighborhood: string | null | undefined,
  neighborhood: NeighborhoodPolygon
): boolean {
  if (!propNeighborhood) return false;

  const normalize = (str: string) =>
    str
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]/g, " ")
      .trim();

  const pNorm = normalize(propNeighborhood);
  const nNameNorm = normalize(neighborhood.name);
  const nShortNorm = normalize(neighborhood.shortName || "");
  const nIdNorm = normalize(neighborhood.id.replace(/-/g, " "));
  const nDistNorm = normalize(neighborhood.district);

  if (pNorm === nShortNorm || pNorm === nNameNorm || pNorm === nIdNorm) return true;
  if (pNorm.includes(nShortNorm) || nShortNorm.includes(pNorm)) return true;
  if (pNorm.includes(nIdNorm) || nIdNorm.includes(pNorm)) return true;
  if (pNorm.includes(nNameNorm) || nNameNorm.includes(pNorm)) return true;
  if (nDistNorm.length > 3 && (pNorm.includes(nDistNorm) || nDistNorm.includes(pNorm))) return true;

  // Specific alias mappings
  if (neighborhood.id === "ruzafa" && (pNorm.includes("russafa") || pNorm.includes("eixample"))) return true;
  if (neighborhood.id === "el-carmen" && (pNorm.includes("carmen") || pNorm.includes("ciutat vella") || pNorm.includes("centro"))) return true;
  if (neighborhood.id === "el-botanic" && (pNorm.includes("botanic") || pNorm.includes("extramurs") || pNorm.includes("jardi botanic"))) return true;
  if (neighborhood.id === "el-cabanyal" && (pNorm.includes("cabanyal") || pNorm.includes("canyamelar") || pNorm.includes("poblats maritims") || pNorm.includes("maritimo") || pNorm.includes("malvarrosa"))) return true;
  if (neighborhood.id === "benimaclet" && pNorm.includes("benimaclet")) return true;

  return false;
}

/**
 * Finds the matching canonical neighborhood for a property if one exists.
 */
export function findMatchingNeighborhood(
  propNeighborhood: string | null | undefined,
  neighborhoodsList: NeighborhoodPolygon[] = VALENCIA_NEIGHBORHOODS
): NeighborhoodPolygon | null {
  if (!propNeighborhood) return null;
  return neighborhoodsList.find((n) => isPropertyInNeighborhood(propNeighborhood, n)) || null;
}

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
  district: string;
  avgPricePerSqm: number;
  avgRentPerSqm: number;
  atmosphere: string;
  safetyRating: number;
  centroid: [number, number]; // [x, y] on SVG viewBox
  polygon: [number, number][]; // [[x, y], ...] on normalized 0-1000 grid
  highlights: string[];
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
    distanceFromStartKm: 2650,
    segmentDistanceKm: 450,
    driveTime: "4h 30m",
    hotelName: "Target Apartment / Temporary Base",
    parkingSecurity: "Target property garage / private long-term garage",
    tollNote: "Spanish AP-7 (La Jonquera ➔ Valencia): €0.00 (Toll-Free)",
  },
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
 * Valencia City Neighborhood Polygons (Normalized to 0-1000 SVG coordinate box)
 */
export const VALENCIA_NEIGHBORHOODS: NeighborhoodPolygon[] = [
  {
    id: "ruzafa",
    name: "Ruzafa (L'Eixample)",
    district: "Eixample",
    avgPricePerSqm: 2950,
    avgRentPerSqm: 14.5,
    atmosphere: "Trendy, bohemian, vibrant dining & cafe culture, close to Central Park",
    safetyRating: 5,
    centroid: [520, 620],
    polygon: [
      [460, 560],
      [580, 560],
      [600, 680],
      [530, 710],
      [450, 650],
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
    district: "Benimaclet",
    avgPricePerSqm: 2300,
    avgRentPerSqm: 12.0,
    atmosphere: "Village vibe, youthful, relaxed plazas, direct tram to beach and metro to center",
    safetyRating: 5,
    centroid: [680, 260],
    polygon: [
      [600, 200],
      [760, 200],
      [780, 320],
      [650, 350],
      [580, 270],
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
    district: "Extramurs",
    avgPricePerSqm: 2750,
    avgRentPerSqm: 13.5,
    atmosphere: "Historic, adjacent to botanical gardens and Turia park, quiet residential",
    safetyRating: 5,
    centroid: [350, 450],
    polygon: [
      [280, 380],
      [420, 380],
      [430, 520],
      [310, 540],
      [260, 460],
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
    district: "Ciutat Vella",
    avgPricePerSqm: 3200,
    avgRentPerSqm: 15.0,
    atmosphere: "Historic heart, narrow alleys, vibrant squares, medieval architecture",
    safetyRating: 4,
    centroid: [460, 370],
    polygon: [
      [390, 300],
      [530, 300],
      [550, 440],
      [430, 460],
      [370, 380],
    ],
    highlights: [
      "Iconic medieval gates (Torres de Serranos)",
      "Plaça del Tossal & street art",
      "Llotja de la Seda (UNESCO site)",
      "Central Market (Mercat Central)",
    ],
  },
];

/**
 * Returns SVG path string for a neighborhood polygon.
 */
export function getNeighborhoodPolygonSvg(neighborhood: NeighborhoodPolygon): string {
  if (neighborhood.polygon.length === 0) return "";
  const points = neighborhood.polygon.map(([x, y]) => `${x},${y}`);
  return `M ${points[0]} L ${points.slice(1).join(" L ")} Z`;
}

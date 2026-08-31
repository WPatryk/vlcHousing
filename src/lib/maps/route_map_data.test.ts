import { describe, it, expect } from "vitest";
import {
  ROUTE_A_WAYPOINTS,
  ROUTE_A_CORRIDOR_COORDS,
  VALENCIA_NEIGHBORHOODS,
  projectGeoToSvg,
  getRoutePathD,
  getNeighborhoodPolygonSvg,
  isPropertyInNeighborhood,
} from "./route_map_data";

describe("Route A Transit Corridor & Valencia Neighborhood Map Data", () => {
  it("provides all 5 canonical Route A waypoints with secure parking info", () => {
    expect(ROUTE_A_WAYPOINTS).toHaveLength(5);

    const warsaw = ROUTE_A_WAYPOINTS[0];
    expect(warsaw.name).toBe("Warsaw");
    expect(warsaw.country).toBe("Poland");
    expect(warsaw.type).toBe("origin");
    expect(warsaw.lat).toBeCloseTo(52.2297, 2);
    expect(warsaw.lng).toBeCloseTo(21.0122, 2);

    const nuremberg = ROUTE_A_WAYPOINTS[1];
    expect(nuremberg.name).toBe("Nuremberg");
    expect(nuremberg.country).toBe("Germany");
    expect(nuremberg.day).toBe(1);
    expect(nuremberg.parkingSecurity).toContain("underground");

    const valence = ROUTE_A_WAYPOINTS[2];
    expect(valence.name).toBe("Valence");
    expect(valence.country).toBe("France");
    expect(valence.day).toBe(2);

    const girona = ROUTE_A_WAYPOINTS[3];
    expect(girona.name).toBe("Girona");
    expect(girona.country).toBe("Spain");
    expect(girona.day).toBe(3);

    const valencia = ROUTE_A_WAYPOINTS[4];
    expect(valencia.name).toBe("Valencia");
    expect(valencia.country).toBe("Spain");
    expect(valencia.type).toBe("destination");
    expect(valencia.lat).toBeCloseTo(39.4699, 2);
    expect(valencia.lng).toBeCloseTo(-0.3763, 2);
  });

  it("provides continuous driving corridor coordinates connecting Warsaw to Valencia", () => {
    expect(ROUTE_A_CORRIDOR_COORDS.length).toBeGreaterThanOrEqual(30);

    // Starts in Warsaw area
    const start = ROUTE_A_CORRIDOR_COORDS[0];
    expect(start[0]).toBeCloseTo(52.23, 1);
    expect(start[1]).toBeCloseTo(21.01, 1);

    // Ends in Valencia
    const end = ROUTE_A_CORRIDOR_COORDS[ROUTE_A_CORRIDOR_COORDS.length - 1];
    expect(end[0]).toBeCloseTo(39.47, 1);
    expect(end[1]).toBeCloseTo(-0.38, 1);

    // Latitudes generally decrease from North (Warsaw ~52°N) to South (Valencia ~39.5°N)
    expect(start[0]).toBeGreaterThan(end[0]);
  });

  it("projects geographic coordinates into SVG viewBox boundaries", () => {
    // Test bounding box projection
    const bounds = {
      minLat: 38.5,
      maxLat: 53.5,
      minLng: -2.0,
      maxLng: 22.0,
    };
    const width = 800;
    const height = 500;

    // Warsaw (top right)
    const warsawSvg = projectGeoToSvg(52.23, 21.01, bounds, width, height);
    expect(warsawSvg.x).toBeGreaterThan(650);
    expect(warsawSvg.y).toBeLessThan(100);

    // Valencia (bottom left)
    const valenciaSvg = projectGeoToSvg(39.47, -0.38, bounds, width, height);
    expect(valenciaSvg.x).toBeLessThan(150);
    expect(valenciaSvg.y).toBeGreaterThan(400);
  });

  it("generates an SVG path string for the Route A driving line", () => {
    const bounds = {
      minLat: 38.5,
      maxLat: 53.5,
      minLng: -2.0,
      maxLng: 22.0,
    };
    const pathD = getRoutePathD(ROUTE_A_WAYPOINTS, bounds, 800, 500);

    expect(pathD).toMatch(/^M\s*\d+(\.\d+)?,\d+(\.\d+)?(\s+L\s*\d+(\.\d+)?,\d+(\.\d+)?)+$/);
  });

  it("contains canonical Valencia neighborhoods with price/m² and polygon coordinates", () => {
    expect(VALENCIA_NEIGHBORHOODS.length).toBeGreaterThanOrEqual(4);

    const ruzafa = VALENCIA_NEIGHBORHOODS.find((n) => n.id === "ruzafa");
    expect(ruzafa).toBeDefined();
    expect(ruzafa?.name).toContain("Ruzafa");
    expect(ruzafa?.avgPricePerSqm).toBe(2950);
    expect(ruzafa?.avgRentPerSqm).toBe(14.5);
    expect(ruzafa?.polygon.length).toBeGreaterThanOrEqual(3);

    const benimaclet = VALENCIA_NEIGHBORHOODS.find((n) => n.id === "benimaclet");
    expect(benimaclet?.avgPricePerSqm).toBe(2300);
    expect(benimaclet?.avgRentPerSqm).toBe(12.0);

    const botanic = VALENCIA_NEIGHBORHOODS.find((n) => n.id === "el-botanic");
    expect(botanic?.avgPricePerSqm).toBe(2750);

    const carmen = VALENCIA_NEIGHBORHOODS.find((n) => n.id === "el-carmen");
    expect(carmen?.avgPricePerSqm).toBe(3200);
  });

  it("generates valid SVG polygon path for neighborhood boundaries", () => {
    const ruzafa = VALENCIA_NEIGHBORHOODS.find((n) => n.id === "ruzafa")!;
    const svgPath = getNeighborhoodPolygonSvg(ruzafa);

    expect(svgPath).toMatch(/^M\s*[\d.]+,[\d.]+(\s*L\s*[\d.]+,[\d.]+)+\s*Z$/i);
  });

  it("accurately matches property neighborhood strings with canonical zones", () => {
    const ruzafa = VALENCIA_NEIGHBORHOODS.find((n) => n.id === "ruzafa")!;
    const botanic = VALENCIA_NEIGHBORHOODS.find((n) => n.id === "el-botanic")!;
    const carmen = VALENCIA_NEIGHBORHOODS.find((n) => n.id === "el-carmen")!;
    const benimaclet = VALENCIA_NEIGHBORHOODS.find((n) => n.id === "benimaclet")!;
    const cabanyal = VALENCIA_NEIGHBORHOODS.find((n) => n.id === "el-cabanyal")!;

    expect(isPropertyInNeighborhood("Ruzafa (L'Eixample)", ruzafa)).toBe(true);
    expect(isPropertyInNeighborhood("Ruzafa", ruzafa)).toBe(true);
    expect(isPropertyInNeighborhood("Russafa", ruzafa)).toBe(true);
    expect(isPropertyInNeighborhood("Eixample", ruzafa)).toBe(true);

    expect(isPropertyInNeighborhood("El Botànic (Extramurs)", botanic)).toBe(true);
    expect(isPropertyInNeighborhood("El Botanic", botanic)).toBe(true);
    expect(isPropertyInNeighborhood("Extramurs", botanic)).toBe(true);

    expect(isPropertyInNeighborhood("El Carmen (Ciutat Vella)", carmen)).toBe(true);
    expect(isPropertyInNeighborhood("El Carmen", carmen)).toBe(true);
    expect(isPropertyInNeighborhood("Ciutat Vella", carmen)).toBe(true);

    expect(isPropertyInNeighborhood("Benimaclet", benimaclet)).toBe(true);
    expect(isPropertyInNeighborhood("El Cabanyal", cabanyal)).toBe(true);
    expect(isPropertyInNeighborhood("Canyamelar", cabanyal)).toBe(true);

    // Negative matches
    expect(isPropertyInNeighborhood("Benimaclet", ruzafa)).toBe(false);
    expect(isPropertyInNeighborhood(null, ruzafa)).toBe(false);
  });
});

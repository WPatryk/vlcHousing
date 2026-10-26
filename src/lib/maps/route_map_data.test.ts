import { describe, it, expect } from "vitest";
import { VALENCIA_NEIGHBORHOODS, getNeighborhoodPolygonSvg, isPropertyInNeighborhood } from "./route_map_data";
describe("Valencia neighbourhood geography", () => {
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

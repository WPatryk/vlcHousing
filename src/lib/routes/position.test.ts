import { describe, expect, it } from "vitest";
import { composeRoute } from "./route_catalog";
import { snapToRoute } from "./position";

const route = composeRoute("R1", "PL_S8_A4");

describe("route position", () => {
  it("places the A4 border at the researched 547.4 km from Warsaw", () => {
    const position = snapToRoute(route, 51.1997, 14.9591);
    expect(position.kmFromStart).toBeCloseTo(547.4, 1);
    expect(position.offRouteKm).toBeLessThan(1);
    expect(position.nearestNodeId).toBe("pl-de-zgorzelec-gorlitz");
    expect(position.status).toBe("on_route");
  });
});

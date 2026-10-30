import { describe, expect, it } from "vitest";
import { composeRoute, kmFromStart } from "./route_catalog";
import { snapToRoute } from "./position";

// Saved 2026-10-26 route research identifies this A72 point near Plauen.
// Provenance: .scratch/adjustable-road-trip-next/evidence/64/research/route-reeval-2026-10.md.
const A72_PLAUEN = { lat: 50.549, lng: 12.271 };

describe("shorter German motorway connection", () => {
  it.each(["R1", "R1B", "R2", "R3"])("accepts a confirmed GPS position on A72 for %s with the S8 entry", (routeId) => {
    const route = composeRoute(routeId, "PL_S8_A4");
    expect(snapToRoute(route, A72_PLAUEN.lat, A72_PLAUEN.lng).status).toBe("on_route");
  });

  it("uses the measured Dresden–Nuremberg parent instead of scaling the whole route", () => {
    const connection = composeRoute("R1", "PL_S8_A4").segments.filter(segment => ["de-dresden", "de-chemnitz", "de-hof"].includes(segment.fromNodeId));
    expect(connection.reduce((sum, segment) => sum + segment.roadKm, 0)).toBe(303.2);
    expect(connection.reduce((sum, segment) => sum + segment.typicalMinutes, 0)).toBe(170);
  });

  it("keeps the original road and distance available for existing bookings and progress", () => {
    const route = composeRoute("R1", "PL_S8_A4", "hermsdorf");
    expect(route.germanConnection).toBe("hermsdorf");
    expect(kmFromStart(route, "de-hermsdorfer-kreuz")).toBe(791.6);
    expect(kmFromStart(route, "de-nuernberg")).toBe(991.2);
    expect(kmFromStart(route, "es-valencia")).toBe(2766.8);
  });

  it("reads an unreviewed old connection as the original path without losing its upgrade marker", () => {
    const route = composeRoute("R1", "PL_S8_A4", null);
    expect(route.germanConnection).toBe("hermsdorf");
    expect(kmFromStart(route, "es-valencia")).toBe(2766.8);
  });
});

import { composeRoute, DEFAULT_ROUTE_TOTAL_KM, kmFromStart } from "../../../../../src/lib/routes/route_catalog";
import { RouteCatalogError } from "../../../../../src/lib/routes/route_types";

const rejections = [["invalid", "PL_S8_A4"], ["R1", "invalid"]].map(([routeId, entryLeg]) => {
  try {
    composeRoute(routeId, entryLeg);
    throw new Error("Invalid selection was accepted");
  } catch (error) {
    if (!(error instanceof RouteCatalogError)) throw error;
    return { routeId, entryLeg, error: error.name, code: error.code };
  }
});
const routes = ["R1", "R1B", "R2", "R3"].flatMap(id => ["PL_S8_A4", "PL_A2"].map(leg => {
  const route = composeRoute(id, leg);
  const tolls = route.segments.flatMap(segment => segment.tolls);
  return { id, leg, roadKm: kmFromStart(route, "es-valencia"), nodes: route.nodes.length,
    segments: route.segments.length, unknownTollAmounts: tolls.filter(toll => !Number.isFinite(toll.amountEur)).length };
}));
console.log(JSON.stringify({ defaultDisplayKm: DEFAULT_ROUTE_TOTAL_KM, rejections, routes }, null, 2));

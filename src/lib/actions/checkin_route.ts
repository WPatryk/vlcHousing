import { composeRoute, kmFromStart } from "../routes/route_catalog";
import type { CheckinInput } from "../pwa/checkin_queue";

/** Validates a check-in against the route it was tapped on and returns that route's id; payloads queued before route stamping use the server's active route. */
export function stampCheckinRoute(checkin: CheckinInput, plan: { activeRouteId: string; entryLeg: string }): string {
  const route = composeRoute(checkin.routeId ?? plan.activeRouteId, plan.entryLeg);
  const totalKm = kmFromStart(route, route.nodes[route.nodes.length - 1].id);
  if (checkin.kmFromStart > totalKm) throw new Error("Check-in is beyond the active route");
  if (checkin.nodeId && kmFromStart(route, checkin.nodeId) !== checkin.kmFromStart) throw new Error("Check-in kilometres do not match the route node");
  return route.id;
}

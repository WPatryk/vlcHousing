import { composeRoute, kmFromStart } from "../routes/route_catalog";
import type { CheckinInput } from "../pwa/checkin_queue";
import type { GermanConnection } from "../routes/route_types";
import { ROUTE_CHANGED_ERROR } from "./trip_validation";

export const CHECKIN_BEYOND_ROUTE_ERROR = "Check-in is beyond the active route";
export const CHECKIN_NODE_MISMATCH_ERROR = "Check-in kilometres do not match the route node";

/** Validates a check-in against the route it was tapped on and returns that route's id; payloads queued before route stamping use the server's active route. */
export function stampCheckinRoute(checkin: CheckinInput, plan: { activeRouteId: string; entryLeg: string; germanConnection: GermanConnection | null }): string {
  const connection = plan.germanConnection ?? "hermsdorf";
  if ((checkin.germanConnection ?? "hermsdorf") !== connection) throw new Error(ROUTE_CHANGED_ERROR);
  const route = composeRoute(checkin.routeId ?? plan.activeRouteId, plan.entryLeg, connection);
  const totalKm = kmFromStart(route, route.nodes[route.nodes.length - 1].id);
  if (checkin.kmFromStart > totalKm) throw new Error(CHECKIN_BEYOND_ROUTE_ERROR);
  if (checkin.nodeId && kmFromStart(route, checkin.nodeId) !== checkin.kmFromStart) throw new Error(CHECKIN_NODE_MISMATCH_ERROR);
  return route.id;
}

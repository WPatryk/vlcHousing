/** Offline position estimates use catalog road distances, never straight-line travel distances. */
import { kmFromStart } from "./route_catalog";
import type { RouteDefinition, RouteSegment } from "./route_types";

const EARTH_RADIUS_KM = 6371;
const RADIANS_PER_DEGREE = Math.PI / 180;
export const OFF_ROUTE_LIMIT_KM = 25;
const SOURCE_PRIORITY = { gps: 0, odometer: 1, tap: 2 } as const;

export interface PositionCheckin {
  at: string;
  source: "tap" | "odometer" | "gps";
  kmFromStart: number;
}

function projectEdge(a: [number, number], b: [number, number], lat: number, lng: number) {
  const longitudeScale = Math.cos((a[0] + b[0]) / 2 * RADIANS_PER_DEGREE);
  const kmPerDegree = EARTH_RADIUS_KM * RADIANS_PER_DEGREE;
  const dx = (b[1] - a[1]) * longitudeScale * kmPerDegree;
  const dy = (b[0] - a[0]) * kmPerDegree;
  const px = (lng - a[1]) * longitudeScale * kmPerDegree;
  const py = (lat - a[0]) * kmPerDegree;
  const squaredLength = dx * dx + dy * dy;
  const fraction = squaredLength === 0 ? 0 : Math.max(0, Math.min(1, (px * dx + py * dy) / squaredLength));
  return { fraction, lengthKm: Math.sqrt(squaredLength), offRouteKm: Math.hypot(px - fraction * dx, py - fraction * dy) };
}

function snapToSegment(segment: RouteSegment, lat: number, lng: number) {
  if (segment.polyline.length < 2) throw new Error("Route segment needs a polyline");
  const edges = segment.polyline.slice(1).map((point, index) => projectEdge(segment.polyline[index], point, lat, lng));
  const lengthKm = edges.reduce((sum, edge) => sum + edge.lengthKm, 0);
  if (lengthKm === 0) throw new Error("Route segment has no length");
  let travelledKm = 0;
  let best = { km: 0, offRouteKm: Infinity };
  for (const edge of edges) {
    if (edge.offRouteKm < best.offRouteKm) {
      best = { km: (travelledKm + edge.fraction * edge.lengthKm) / lengthKm * segment.roadKm, offRouteKm: edge.offRouteKm };
    }
    travelledKm += edge.lengthKm;
  }
  return best;
}

/** A snap outside the corridor is informational only; callers must never save it automatically. */
export function snapToRoute(route: RouteDefinition, lat: number, lng: number) {
  if (!Number.isFinite(lat) || !Number.isFinite(lng) || Math.abs(lat) > 90 || Math.abs(lng) > 180) throw new Error("Invalid coordinates");
  if (route.segments.length === 0) throw new Error("Route is empty");
  let travelledKm = 0;
  let best = { kmFromStart: 0, offRouteKm: Infinity };
  for (const segment of route.segments) {
    const snap = snapToSegment(segment, lat, lng);
    if (snap.offRouteKm < best.offRouteKm) best = { kmFromStart: travelledKm + snap.km, offRouteKm: snap.offRouteKm };
    travelledKm += segment.roadKm;
  }
  const distance = Math.min(best.kmFromStart, kmFromStart(route, route.nodes[route.nodes.length - 1].id));
  const nearestNode = route.nodes.reduce((nearest, node) => Math.abs(kmFromStart(route, node.id) - distance) < Math.abs(kmFromStart(route, nearest.id) - distance) ? node : nearest);
  return { ...best, kmFromStart: distance, nearestNodeId: nearestNode.id, status: best.offRouteKm > OFF_ROUTE_LIMIT_KM ? "off_route" as const : "on_route" as const };
}

export function kmFromOdometer(startOdometerKm: number, currentOdometerKm: number, totalKm: number): number {
  if (![startOdometerKm, currentOdometerKm, totalKm].every(value => Number.isFinite(value) && value >= 0)) throw new Error("Invalid odometer reading");
  return Math.max(0, Math.min(totalKm, currentOdometerKm - startOdometerKm));
}

/** Check-ins saved before route stamping have no route and count for the active one; nothing is deleted or re-projected. */
export function checkinsForRoute<T extends { routeId?: string | null }>(checkins: readonly T[], routeId: string): T[] {
  return checkins.filter(item => item.routeId == null || item.routeId === routeId);
}

/** Timestamps are instants: different UTC offsets can describe the same check-in time. */
export function currentPosition<T extends PositionCheckin>(checkins: readonly T[]): T | undefined {
  return checkins.reduce<T | undefined>((latest, checkin) => {
    if (!latest) return checkin;
    const differenceMs = Date.parse(checkin.at) - Date.parse(latest.at);
    if (differenceMs > 0) return checkin;
    if (differenceMs === 0 && SOURCE_PRIORITY[checkin.source] >= SOURCE_PRIORITY[latest.source]) return checkin;
    return latest;
  }, undefined);
}

/** Passed state for route nodes follows the latest position, including backward corrections. */
export function deriveCheckpoints(route: RouteDefinition, checkins: readonly PositionCheckin[]) {
  const position = currentPosition(checkins);
  return route.nodes.filter(node => ["border", "city", "overnight_candidate"].includes(node.kind)).map(node => {
    const km = kmFromStart(route, node.id);
    return { ...node, kmFromStart: km, isPassed: position !== undefined && km <= position.kmFromStart };
  });
}

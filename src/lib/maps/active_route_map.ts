import type { TripOvernightStay } from "@/db/schema";
import { daysBetween } from "../calculators/trip_planner_time";
import type { TripPlan, TripPosition } from "../calculators/trip_planner_types";
import { findStayLockState } from "../calculators/trip_workspace";
import type { RouteNode, RouteDefinition } from "../routes/route_types";

type MapMarker = RouteNode & { state: "origin" | "destination" | "border" | "locked" | "held" | "suggested"; night?: number };

const RADIANS_PER_DEGREE = Math.PI / 180;

function pointOnPolyline(points: [number, number][], fraction: number): [number, number] {
  const lengths = points.slice(1).map((point, index) => Math.hypot(point[0] - points[index][0],
    (point[1] - points[index][1]) * Math.cos((point[0] + points[index][0]) / 2 * RADIANS_PER_DEGREE)));
  let remaining = lengths.reduce((sum, length) => sum + length, 0) * fraction;
  for (const [index, length] of lengths.entries()) {
    if (remaining > length) { remaining -= length; continue; }
    const ratio = length === 0 ? 0 : remaining / length;
    return [points[index][0] + (points[index + 1][0] - points[index][0]) * ratio,
      points[index][1] + (points[index + 1][1] - points[index][1]) * ratio];
  }
  return points[points.length - 1];
}

function positionCoordinate(route: RouteDefinition, km: number): [number, number] {
  let remainingKm = Math.max(0, km);
  for (const segment of route.segments) {
    if (remainingKm > segment.roadKm) { remainingKm -= segment.roadKm; continue; }
    return pointOnPolyline(segment.polyline, remainingKm / segment.roadKm);
  }
  return route.segments[route.segments.length - 1].polyline.at(-1)!;
}

export function buildRouteMap({ route, plan, stays, position }: {
  route: RouteDefinition; plan: TripPlan; stays: TripOvernightStay[]; position?: TripPosition;
}) {
  const markers: MapMarker[] = route.nodes.filter(node => ["origin", "destination", "border"].includes(node.kind))
    .map(node => ({ ...node, state: node.kind as "origin" | "destination" | "border" }));
  plan.days.forEach(day => {
    const nightIndex = daysBetween(plan.derived.departureAt.slice(0, 10), day.date) + 1;
    const node = route.nodes.find(candidate => candidate.id === day.overnightNodeId);
    if (node) markers.push({ ...node, state: findStayLockState(stays, nightIndex, node.id), night: nightIndex });
  });
  return { coordinates: route.segments.flatMap(segment => segment.polyline), markers,
    position: position && positionCoordinate(route, position.kmFromStart) };
}

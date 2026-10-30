import { readFileSync, writeFileSync } from "node:fs";
import { composeRoute, kmFromStart } from "../../../../src/lib/routes/route_catalog";
import { planTrip } from "../../../../src/lib/calculators/trip_planner";
import type { DrivingLimits } from "../../../../src/lib/calculators/trip_planner_types";

const evidence = ".scratch/adjustable-road-trip-next/evidence/64";
const raw = (engine: string, connection: string) => JSON.parse(readFileSync(`${evidence}/research/raw/${engine}_whole_JCT_${connection}.json`, "utf8")).response;
const direct = raw("osrm", "dresden-nuernberg-free").routes[0];
const oldOsrm = raw("osrm", "dresden-hermsdorf-nuernberg").routes[0];
const newValhalla = raw("valhalla", "dresden-nuernberg-free").trip.summary;
const oldValhalla = raw("valhalla", "dresden-hermsdorf-nuernberg").trip.summary;
const metresPerKm = 1000;
const secondsPerMinute = 60;
const engineCount = 2;
const meanNewKm = (direct.distance / metresPerKm + newValhalla.length) / engineCount;
const meanOldKm = (oldOsrm.distance / metresPerKm + oldValhalla.length) / engineCount;
const meanNewMinutes = (direct.duration + newValhalla.time) / engineCount / secondsPerMinute;
const meanOldMinutes = (oldOsrm.duration + oldValhalla.time) / engineCount / secondsPerMinute;
const limits: DrivingLimits = { preferredBlockMinutes: 240, maxBlockMinutes: 300, maxBlocksPerDay: 2,
  maxDailyDrivingMinutes: 600, dayElapsedWarnMinutes: 660, midBlockStopMinutes: 15, mainBreakMinutes: 60,
  earliestStartLocalTime: "07:00", darkness: "warn", paceKmh: 105 };
const lockedStays = [{ nightIndex: 1, nodeId: "de-hermsdorfer-kreuz" }];
const anchors = { departureAt: "2026-11-03T07:00:00+01:00", days: 4 };
const results = ["R1", "R1B", "R2", "R3"].map(routeId => {
  const before = composeRoute(routeId, "PL_S8_A4", "hermsdorf");
  const dresdenSegment = before.segments.find(segment => segment.fromNodeId === "de-dresden")!;
  // In-memory connection probe only: replace the two bypassed segments using the saved engine geometry.
  const after = { ...before, nodes: before.nodes.filter(node => node.id !== "de-hermsdorfer-kreuz"),
    segments: before.segments.filter(segment => segment.fromNodeId !== "de-hermsdorfer-kreuz").map(segment =>
      segment === dresdenSegment ? { ...segment, toNodeId: "de-nuernberg", roadKm: meanNewKm,
        typicalMinutes: meanNewMinutes, roads: ["A4", "A72", "A9"],
        polyline: direct.geometry.coordinates.map(([lng, lat]: [number, number]): [number, number] => [lat, lng]) } : segment) };
  const oldPlan = planTrip({ route: before, anchors, limits, lockedStays });
  let candidateError = "";
  try { planTrip({ route: after, anchors, limits, lockedStays }); } catch (error) { candidateError = String(error); }
  return { routeId, oldBookingPlanFeasible: oldPlan.feasible,
    oldBookingDay: oldPlan.days.find(day => day.overnightNodeId === "de-hermsdorfer-kreuz"),
    candidateError, oldNurembergKm: kmFromStart(before, "de-nuernberg"),
    candidateNurembergKm: kmFromStart(after, "de-nuernberg"),
    oldTotalKm: kmFromStart(before, "es-valencia"), candidateTotalKm: kmFromStart(after, "es-valencia") };
});
const output = { isSynthetic: true, isApplicationChanged: false, isHouseholdDataRead: false,
  sharedDataBasis: "OSRM and Valhalla both use OpenStreetMap; agreement is not an independent road survey.",
  meanNewKm, meanOldKm, savingKm: meanOldKm - meanNewKm, meanNewMinutes, meanOldMinutes,
  savingMinutes: meanOldMinutes - meanNewMinutes, results };
writeFileSync(`${evidence}/compatibility.json`, JSON.stringify(output, null, 2) + "\n");
console.log(JSON.stringify(output, null, 2));

import type { TripOvernightStay } from "@/db/schema";
import { kmFromStart } from "../routes/route_catalog";
import type { RouteNode } from "../routes/route_types";
import { buildActivePlan, effectiveNow, type ActivePlanInput } from "./trip_workspace";
import { computeSavedTrip } from "./trip_settings";
import { daysBetween, localDate } from "./trip_planner_time";
import type { PlannedDay } from "./trip_planner_types";
import { checkGarageClearance } from "./transit_hotels";
import { previewDrivingAllowance } from "./trip_allowance";

const MS_PER_MINUTE = 60_000;
const CHOICE_LIMIT = 3;

export function dayDrivingMinutes(day: PlannedDay): number {
  return day.blocks.reduce((sum, block) => sum + (Date.parse(block.endAt) - Date.parse(block.startAt)) / MS_PER_MINUTE
    - block.stops.filter(stop => stop.kind === "mid_block").reduce((minutes, stop) => minutes + stop.minutes, 0), 0);
}

function candidatePreview(input: ActivePlanInput, node: RouteNode, nightIndex: number, previousDepartureAt: string) {
  const existing = input.stays.find(stay => stay.nightIndex === nightIndex);
  const choice: TripOvernightStay = { hotelName: null, address: null, phone: null, bookingRef: null, bookingUrl: null, nightRateEur: null,
    parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null, updatedBy: "Patryk", updatedAt: "",
    ...existing, nightIndex, nodeId: node.id, status: "suggested" };
  const stays = [...input.stays.filter(stay => stay.nightIndex !== nightIndex), choice];
  try {
    computeSavedTrip(input.settings, [...stays.filter(stay => stay.status === "locked"), choice]);
    const { active, canSave } = previewDrivingAllowance({ ...input, stays, previousDepartureAt });
    if (!canSave || active.isHeldDropped) return undefined;
    const day = active.plan.days.find(day => day.overnightNodeId === node.id && daysBetween(active.plan.derived.departureAt.slice(0, 10), day.date) + 1 === nightIndex);
    if (!day) return undefined;
    return { node, active, day, nightIndex, drivingMinutes: dayDrivingMinutes(day) };
  } catch { return undefined; }
}

/** Only catalog overnights that the existing whole-trip and remaining-trip planners can reach. */
export function findTonightStops(input: ActivePlanInput & { now: string; remainingDrivingMinutes?: number }) {
  const now = input.position ? effectiveNow(input.position, input.now) : input.now;
  const baseline = buildActivePlan({ ...input, now });
  const date = localDate(Date.parse(now), "Europe/Warsaw");
  const day = baseline.plan.days.find(day => day.date >= date);
  const none = { baseline, plannedNode: undefined, choices: [] };
  if (!day?.overnightNodeId) return none;
  const nightIndex = daysBetween(baseline.plan.derived.departureAt.slice(0, 10), day.date) + 1;
  const plannedNode = baseline.route.nodes.find(node => node.id === day.overnightNodeId);
  const booked = input.stays.find(stay => stay.nightIndex === nightIndex && stay.status === "locked");
  const nodes = baseline.route.nodes.filter(node => node.overnight && kmFromStart(baseline.route, node.id) >= day.startKm);
  const choices = nodes.filter(node => !booked || booked.nodeId === node.id)
    .filter(node => booked || checkGarageClearance({ garageHeightLimitM: node.overnight?.typicalGarageHeightM ?? null, vehicleHeightWithBoxM: input.vehicleHeightM ?? null }) !== "too_low")
    .map(node => candidatePreview({ ...input, now }, node, nightIndex, baseline.plan.derived.departureAt))
    .filter(choice => choice !== undefined)
    .filter(choice => choice.day.date === day.date && choice.drivingMinutes <= (input.remainingDrivingMinutes ?? Infinity));
  choices.sort((a, b) => Number(b.node.id === plannedNode?.id) - Number(a.node.id === plannedNode?.id) || b.day.endKm - a.day.endKm);
  return { baseline, plannedNode, choices: choices.slice(0, CHOICE_LIMIT) };
}

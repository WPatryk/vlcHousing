import type { TripOvernightStay } from "@/db/schema";
import type { TripSettings } from "./trip_settings";
import { previewDepartureException } from "./trip_allowance";
import { effectiveNow, type ActivePlanInput } from "./trip_workspace";

const VEHICLE_HEIGHT_MARGIN_M = 0.05;

export interface PreviousPlan {
  settings: TripSettings;
  stays: TripOvernightStay[];
}

function isSameStay(first: TripOvernightStay, second: TripOvernightStay | undefined): boolean {
  if (!second) return false;
  const { updatedAt: _at, updatedBy: _by, ...details } = first;
  const { updatedAt: _otherAt, updatedBy: _otherBy, ...other } = second;
  return JSON.stringify(details) === JSON.stringify(other);
}

function hasBookingConflict(input: ActivePlanInput & { previous: PreviousPlan }): boolean {
  const current = input.stays.filter(stay => stay.status === "locked");
  const previous = input.previous.stays.filter(stay => stay.status === "locked");
  const hasChangedBooking = current.some(stay => !isSameStay(stay, previous.find(row => row.nightIndex === stay.nightIndex)));
  const hasLowGarage = previous.some(stay => stay.garageHeightLimitM !== null && input.vehicleHeightM !== undefined && stay.garageHeightLimitM < input.vehicleHeightM + VEHICLE_HEIGHT_MARGIN_M);
  return hasChangedBooking || hasLowGarage;
}

function isDifferentRoute(current: TripSettings, target: TripSettings): boolean {
  return target.activeRouteId !== current.activeRouteId || target.entryLeg !== current.entryLeg || target.germanConnection !== current.germanConnection;
}

/** Restore saved intent while planning only from the current recorded position. */
export function previewPreviousPlan(input: ActivePlanInput & { previous: PreviousPlan; now: string }) {
  if (input.position) input = { ...input, now: effectiveNow(input.position, input.now) };
  const hasStarted = Date.parse(input.now) >= Date.parse(input.settings.departureAt!);
  const position = input.position ?? (hasStarted ? { kmFromStart: 0, at: input.now } : undefined);
  const target = input.previous;
  const isRouteChanged = isDifferentRoute(input.settings, target.settings);
  const isBookingRefused = hasBookingConflict(input);
  const preview = previewDepartureException({ ...input, position, settings: target.settings, stays: target.stays, saved: input.settings,
    previousDepartureAt: input.settings.departureAt!, now: input.now });
  return { ...preview, isRouteChanged, hasBookingConflict: isBookingRefused, hasArrivalChange: Date.parse(input.settings.arrivalAt!) !== Date.parse(target.settings.arrivalAt!),
    canSave: preview.canSave && !preview.active.isHeldDropped && !isRouteChanged && !isBookingRefused && (!hasStarted || preview.active.isFromPosition) };
}

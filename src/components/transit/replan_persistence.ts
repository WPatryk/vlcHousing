import { cancelOvernightStayAction, saveTripSettingsAction, upsertOvernightStayAction } from "@/app/actions";
import { planTransition, type TripSetup } from "@/lib/calculators/trip_workspace";

const CLEARED_STAY_DETAILS = {
  hotelName: null, address: null, phone: null, bookingRef: null, nightRateEur: null,
  parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null,
} as const;

/**
 * Persists the move from `current` to `target`: settings first (they define the nights), then held stops.
 * Held stops are saved as suggested rows, never locked bookings; details of an older stop on the same night are cleared.
 */
export async function persistTransition(current: TripSetup, target: TripSetup): Promise<boolean> {
  const transition = planTransition(current, target);
  if (transition.isSettingsChanged && !(await saveTripSettingsAction({ ...target.settings, expectedRouteId: current.settings.activeRouteId, expectedEntryLeg: current.settings.entryLeg, expectedConnection: current.settings.germanConnection ?? "hermsdorf" })).success) return false;
  for (const nightIndex of transition.cancelNights) {
    if (!(await cancelOvernightStayAction({ nightIndex })).success) return false;
  }
  for (const stay of transition.upserts) {
    if (!(await upsertOvernightStayAction({ ...stay, ...CLEARED_STAY_DETAILS })).success) return false;
  }
  return true;
}

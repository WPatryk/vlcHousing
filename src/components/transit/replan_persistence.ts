import { assertTripOnline } from "./TripWriteFeedback";
import { saveCompleteTripAction } from "@/app/actions";
import { planTransition, type TripSetup } from "@/lib/calculators/trip_workspace";

const CLEARED_STAY_DETAILS = {
  hotelName: null, address: null, phone: null, bookingRef: null, bookingUrl: null, nightRateEur: null,
  parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null,
} as const;

/** Settings and held stops share one server transaction when a re-plan option is applied. */
export async function persistTransition(current: TripSetup, target: TripSetup, expectedPlanVersion: number) {
  try {
    assertTripOnline();
    const transition = planTransition(current, target);
    return await saveCompleteTripAction({ ...target.settings, expectedPlanVersion,
      expectedRouteId: current.settings.activeRouteId, expectedEntryLeg: current.settings.entryLeg,
      expectedConnection: current.settings.germanConnection ?? "hermsdorf",
      cancelNights: transition.cancelNights,
      upserts: transition.upserts.map(stay => ({ ...stay, ...CLEARED_STAY_DETAILS })),
    });
  } catch (error) {
    return { success: false as const, error: error instanceof Error ? error.message : "Could not save the trip. Reload the plan." };
  }
}

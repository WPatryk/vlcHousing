import { compareRoute } from "@/lib/calculators/route_comparison";
import { DEFAULT_TRIP_SETTINGS } from "@/lib/calculators/trip_settings";
for (const id of ["R1", "R2", "R3"] as const) {
 const { costs } = compareRoute(DEFAULT_TRIP_SETTINGS, id, { consumptionLPer100Km: 8.5 }, [], 4.3945);
 console.log(JSON.stringify({ id, fuel: costs.fuel, knownTotalEur: costs.knownTotalEur }));
}

import { composeRoute } from "../routes/route_catalog";
import type { RouteId } from "../routes/route_types";
import { planTrip } from "./trip_planner";
import type { LockedStay } from "./trip_planner_types";
import type { TripSettings } from "./trip_settings";
import { calculateRouteCosts } from "./route_costs";
import { getDaylight } from "./daylight";

export type CostedStay = LockedStay & { nightRateEur: number | null };
/** Uses only the selected two pins; stored derived anchors must not constrain a different route. */
export function compareRoute(settings: TripSettings, routeId: RouteId, vehicle: { consumptionLPer100Km: number; heightM?: number }, lockedStays: CostedStay[], fxPlnEur: number) {
  const route = composeRoute(routeId, settings.entryLeg, settings.germanConnection);
  const anchors = Object.fromEntries(settings.pinnedAnchors.map(pin => [pin === "days" ? pin : `${pin}At`, pin === "days" ? settings.days : settings[`${pin}At`]]));
  const plan = planTrip({ route, anchors, limits: settings, lockedStays, vehicleHeightM: vehicle.heightM, daylight: getDaylight,
    equipment: { has3pmsf: settings.equipment3pmsf, carriesSocksOrChains: settings.carriesSocksOrChains } });
  const costs = calculateRouteCosts({ route, plan, vehicle, lockedStays, hotelNightRateEur: settings.hotelNightRateEur, fxPlnEur });
  return { route, plan, costs };
}

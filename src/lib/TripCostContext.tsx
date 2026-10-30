"use client";
import { createContext, useContext } from "react";
import { DEFAULT_TRIP_SETTINGS, type TripSettings } from "./calculators/trip_settings";
import { compareRoute, type CostedStay } from "./calculators/route_comparison";
import { estimateRouteBudget } from "./calculators/route_costs";
import { composeRoute, kmFromStart } from "./routes/route_catalog";
import { formatNumber } from "./calculators/currency_converter";
export const TripCostContext = createContext({ settings: DEFAULT_TRIP_SETTINGS, lockedStays: [] as CostedStay[], consumptionLPer100Km: 8.5, heightM: null as number | null, fxPlnEur: 4.3 });
export function useTripCosts() {
  const input = useContext(TripCostContext);
  const comparison = compareRoute(input.settings, input.settings.activeRouteId, { ...input, heightM: input.heightM ?? undefined }, input.lockedStays, input.fxPlnEur);
  return { ...comparison, budget: estimateRouteBudget(comparison.costs), fxPlnEur: input.fxPlnEur };
}
export function useTripDistanceLabel() {
  const { settings } = useContext(TripCostContext);
  const route = composeRoute(settings.activeRouteId, settings.entryLeg, settings.germanConnection);
  return `${formatNumber(Math.round(kmFromStart(route, "es-valencia")))} km`;
}
export type TripCostSettings = { settings: TripSettings; lockedStays: CostedStay[] };

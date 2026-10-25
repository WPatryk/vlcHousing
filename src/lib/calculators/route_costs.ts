/** Route and plan costs. Unknown catalog tolls deliberately propagate NaN; known subtotals are not quotes. */
import type { CountryCode, RouteDefinition } from "../routes/route_types";
import type { TripPlan } from "./trip_planner_types";
import { FR_MOTORWAY_TOLL_EUR } from "./driving_transit_costs";

const COUNTRIES: CountryCode[] = ["PL", "DE", "CH", "FR", "ES"];
const KM_PER_CONSUMPTION_UNIT = 100;
type CostStay = { nightIndex: number; nightRateEur: number | null };
export function calculateRouteCosts({ route, plan, vehicle, hotelNightRateEur, fxPlnEur, lockedStays = [] }: {
  route: RouteDefinition; plan: TripPlan; vehicle: { consumptionLPer100Km: number };
  hotelNightRateEur: number; fxPlnEur: number; lockedStays?: CostStay[];
}) {
  for (const value of [vehicle.consumptionLPer100Km, hotelNightRateEur, fxPlnEur]) {
    if (!Number.isFinite(value) || value < 0) throw new Error("Cost inputs must be finite and nonnegative");
  }
  const fuelByCountry = Object.fromEntries(COUNTRIES.map(country => [country, { km: 0, liters: 0, eur: 0 }])) as Record<CountryCode, { km: number; liters: number; eur: number }>;
  const tollByCountry = { PL: 0, DE: 0, CH: 0, FR: 0, ES: 0 };
  for (const segment of route.segments) {
    const country = route.nodes.find(node => node.id === segment.fromNodeId)?.country;
    if (!country) throw new Error("Missing segment origin");
    const liters = segment.roadKm * vehicle.consumptionLPer100Km / KM_PER_CONSUMPTION_UNIT;
    const fuel = fuelByCountry[country];
    fuel.km += segment.roadKm; fuel.liters += liters; fuel.eur += liters * segment.fuelPriceEurPerL;
    tollByCountry[country] += segment.tolls.reduce((sum, toll) => sum + (toll.confidence === "unverified" ? NaN : toll.amountEur), 0);
  }
  const fuel = { byCountry: fuelByCountry, totalEur: Object.values(fuelByCountry).reduce((sum, item) => sum + item.eur, 0) };
  const tolls = { items: route.segments.flatMap(segment => segment.tolls), byCountry: tollByCountry,
    totalEur: Object.values(tollByCountry).reduce((sum, value) => sum + value, 0) };
  const vignettes = { items: route.vignettes, totalEur: route.vignettes.reduce((sum, item) => sum + item.priceEur, 0) };
  const hotelRates = Array.from({ length: plan.totals.nights }, (_, index) => lockedStays.find(stay => stay.nightIndex === index + 1)?.nightRateEur ?? hotelNightRateEur);
  if (hotelRates.some(rate => !Number.isFinite(rate) || rate < 0)) throw new Error("Invalid locked hotel price");
  const hotels = { nights: plan.totals.nights, totalEur: hotelRates.reduce((sum, rate) => sum + rate, 0) };
  const unverifiedCountries = COUNTRIES.filter(country => !Number.isFinite(tollByCountry[country]));
  const knownTollsEur = tolls.items.filter(item => Number.isFinite(item.amountEur)).reduce((sum, item) => sum + item.amountEur, 0);
  const subtotalEur = fuel.totalEur + vignettes.totalEur + hotels.totalEur;
  return { fuel, tolls, vignettes, hotels, isComplete: unverifiedCountries.length === 0, unverifiedCountries,
    knownTotalEur: subtotalEur + knownTollsEur, totalEur: subtotalEur + tolls.totalEur, totalPln: (subtotalEur + tolls.totalEur) * fxPlnEur };
}

/** Expense tracking replaces the entire incomplete French subtotal with the explicitly labelled legacy estimate. */
export function estimateRouteBudget(costs: ReturnType<typeof calculateRouteCosts>) {
  if (costs.unverifiedCountries.some(country => country !== "FR")) throw new Error("No estimate available for unknown tolls outside France");
  const tollsEur = Object.entries(costs.tolls.byCountry).reduce((sum, [country, value]) => sum + (country === "FR" && !Number.isFinite(value) ? FR_MOTORWAY_TOLL_EUR : value), 0);
  return { totalEur: costs.fuel.totalEur + costs.hotels.totalEur + costs.vignettes.totalEur + tollsEur, isEstimate: !costs.isComplete };
}

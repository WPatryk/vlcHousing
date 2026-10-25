import { DEFAULT_TRIP_SETTINGS } from "../../../../../src/lib/calculators/trip_settings";
import { compareRoute } from "../../../../../src/lib/calculators/route_comparison";
for (const rid of ["R1B","R2","R3"] as const) for (const [eq, socks] of [["unknown", false], ["yes", false], ["no", true], ["no", false]] as const) {
  const r = compareRoute({ ...DEFAULT_TRIP_SETTINGS, equipment3pmsf: eq, carriesSocksOrChains: socks }, rid, { consumptionLPer100Km: 8.5 }, [], 4.3);
  console.log(rid, eq, socks, r.plan.warnings.filter(w => w.code.startsWith("SEASONAL")).map(w => w.code + ":" + w.ruleId));
}

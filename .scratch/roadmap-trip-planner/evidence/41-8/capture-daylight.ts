import { buildActivePlan } from "../../../../src/lib/calculators/trip_workspace";
import { DEFAULT_TRIP_SETTINGS } from "../../../../src/lib/calculators/trip_settings";
import { getDaylight } from "../../../../src/lib/calculators/daylight";

console.log(JSON.stringify(buildActivePlan({ settings: DEFAULT_TRIP_SETTINGS, stays: [], daylight: getDaylight }).plan.days
  .map(day => day.warnings.filter(warning => warning.code === "AFTER_DARK")), null, 2));

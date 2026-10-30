import { buildActivePlan, findBanner, classifySlack } from '../../../../src/lib/calculators/trip_workspace';
import { DEFAULT_TRIP_SETTINGS } from '../../../../src/lib/calculators/trip_settings';
import { getDaylight } from '../../../../src/lib/calculators/daylight';
const settings = { ...DEFAULT_TRIP_SETTINGS, departureAt: '2026-11-03T07:00:00+01:00' };
const position = { kmFromStart: 373.7, at: '2026-11-04T10:00:00+01:00' };
const active = buildActivePlan({ settings, stays: [], position, now: position.at, daylight: getDaylight });
const banner = findBanner({ settings, stays: [], active, position, now: position.at, daylight: getDaylight });
console.log(JSON.stringify({ slack: classifySlack(active.plan.slackMinutes), finalDay: active.plan.days.at(-1), warnings: active.plan.warnings,
  topSuggestion: { kind: banner.options[0].kind, stays: banner.options[0].suggestedStays, finalDay: banner.options[0].plan.days.at(-1) } }, null, 2));

import { composeRoute } from '../../../../src/lib/routes/route_catalog';
import { DEFAULT_TRIP_SETTINGS } from '../../../../src/lib/calculators/trip_settings';
import { suggestReplans } from '../../../../src/lib/calculators/trip_replan';
for (const [km, now] of [[1000,'2026-11-05T20:00:00+01:00'],[1600,'2026-11-05T15:00:00+01:00'],[1800,'2026-11-05T15:00:00+01:00'],[2200,'2026-11-06T07:00:00+01:00'],[100,'2026-11-03T07:00:00+01:00']] as const) {
const options = suggestReplans({route:composeRoute('R1','PL_S8_A4'),settings:DEFAULT_TRIP_SETTINGS,position:{kmFromStart:km,at:now},now,lockedStays:[]});
console.log(JSON.stringify({km,now,options:options.map(o=>({kind:o.kind,arrival:o.summary.arrivalAt,days:o.summary.days,slack:o.summary.slackMinutes,cost:o.costDeltaEur,unlock:o.requiresUnlock,warnings:o.plan.warnings.map(w=>w.code),nights:o.plan.days.map(d=>d.overnightNodeId)}))}));
}

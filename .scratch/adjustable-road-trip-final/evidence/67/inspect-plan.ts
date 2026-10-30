import {computeSavedTrip,DEFAULT_TRIP_SETTINGS} from '../../../../src/lib/calculators/trip_settings';
import {buildTripDocuments} from '../../../../src/lib/export/trip_documents';
for (const minutes of [360,480,540]) {
try {
const plan=computeSavedTrip({...DEFAULT_TRIP_SETTINGS, departureAt:'2026-11-03T12:00:00+01:00',pinnedAnchors:['departure','arrival'],dayDrivingAllowances:[{date:'2026-11-03',scope:'today',minutes}]},[]);
const saved={...plan, id:1 as const, planVersion:1,pinnedAnchors:plan.pinnedAnchors.join(','),speedCapKmh:plan.speedCapKmh??null,updatedAt:'2026-10-31T00:00:00Z',updatedBy:null};
console.log(JSON.stringify({minutes, saved:plan.scheduledArrivalAt, days:buildTripDocuments({plan:saved,stays:[]}).plan.days.map(d=>({date:d.date,km:d.endKm,node:d.overnightNodeId,end:d.endAt}))}));
}catch(e){ console.log(String(e)); }
}

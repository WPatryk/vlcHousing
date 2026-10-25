import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { composeRoute } from '../../../../src/lib/routes/route_catalog';
import { suggestReplans } from '../../../../src/lib/calculators/trip_replan';
import { getDaylight } from '../../../../src/lib/calculators/daylight';
async function main() {
  assert.equal(process.env.TURSO_DATABASE_URL, undefined);
  assert.equal(readFileSync('.env.local', 'utf8').includes('TURSO_DATABASE_URL'), false);
  const { getSavedTrip, readTripSettings } = await import('../../../../src/db/trip_persistence');
  const { client } = await import('../../../../src/db/index');
  const settings = readTripSettings(await getSavedTrip());
  const now = '2026-11-05T20:00:00+01:00';
  const input = { route: composeRoute(settings.activeRouteId, settings.entryLeg), settings, position: {kmFromStart:1000,at:now}, now, lockedStays:[], daylight:getDaylight };
  const options = suggestReplans(input);
  for (const kind of ['extend_today','start_earlier_tomorrow','add_night','shift_arrival','change_unlocked_stay']) assert(options.some(option=>option.kind===kind),kind);
  assert(options.every(option=>!option.requiresUnlock && Number.isFinite(option.costDeltaEur)));
  assert.throws(()=>suggestReplans({...input,now:'2026-11-05T19:00:00+01:00'}),/now cannot precede/);
  console.log(JSON.stringify({source:'worktree data/properties.db, read-only seeded plan',settings,checkin:input.position,options:options.map(({kind,summary,costDeltaEur,movesPinnedArrival,requiresUnlock})=>({kind,summary,costDeltaEur,movesPinnedArrival,requiresUnlock})),rejection:'earlier now rejected'},null,2));
  client.close();
}
main().catch(error=>{console.error(error);process.exitCode=1;});

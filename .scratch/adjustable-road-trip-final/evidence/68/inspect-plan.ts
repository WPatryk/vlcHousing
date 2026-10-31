import { DEFAULT_TRIP_SETTINGS } from '../../../../src/lib/calculators/trip_settings';
import { buildActivePlan } from '../../../../src/lib/calculators/trip_workspace';
import { getDaylight } from '../../../../src/lib/calculators/daylight';
const base = { ...DEFAULT_TRIP_SETTINGS, germanConnection: (process.env.CONNECTION ?? 'a72') as 'a72' | 'hermsdorf', departureAt: '2026-11-03T12:00:00+01:00', pinnedAnchors: ['departure', 'arrival'] as ['departure', 'arrival'] };
const stay = (nightIndex: number, nodeId: string, status: 'locked' | 'suggested') => ({ nightIndex, nodeId, status, hotelName: 'x', address: null, phone: null, bookingRef: null, nightRateEur: null, parkingFeeEur: null, garageHeightLimitM: null, parkingSecurityType: null, notes: null, updatedBy: 'Patryk' as const, updatedAt: '' });
const two = [stay(2, 'fr-mulhouse', 'locked'), stay(3, 'fr-beziers', 'locked')];
const cases: Array<[string, any[], any[], string?]> = [
  ['two', [], two], ['two', [{ date: '2026-11-05', time: '23:00' }], two], ['two', [{ date: '2026-11-05', time: '20:00' }], two],
  ['held', [], [stay(3, 'fr-beziers', 'suggested')]], ['held', [{ date: '2026-11-06', time: '13:00' }], [stay(3, 'fr-beziers', 'suggested')]], ['held', [{ date: '2026-11-06', time: '08:00' }], [stay(3, 'fr-beziers', 'suggested')]],
  ['booked', [{ date: '2026-11-06', time: '13:00' }], [stay(3, 'fr-beziers', 'locked')]], ['booked-moved', [{ date: '2026-11-06', time: '13:00' }], [stay(3, 'fr-beziers', 'locked')], '2026-11-06T22:00:00+01:00'],
];
for (const [name, times, stays, arrivalAt] of cases) {
  const { plan, isHeldDropped } = buildActivePlan({ settings: { ...base, dayDepartureTimes: times, ...(arrivalAt ? { arrivalAt } : {}) }, stays, daylight: getDaylight });
  console.log(name, JSON.stringify({ times, feasible: plan.feasible, isHeldDropped, arrival: plan.days.at(-1)?.endAt, nights: plan.totals.nights,
    days: plan.days.map(d => [d.date, d.startAt.slice(11, 16), d.endAt.slice(5, 16), d.endKm, d.overnightNodeId]), warnings: [...new Set(plan.warnings.map(w => w.code + (w.nightIndex ?? '')))] }));
}

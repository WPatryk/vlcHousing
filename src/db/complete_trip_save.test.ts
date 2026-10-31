import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_RELOCATION_PROFILE } from "@/lib/calculators/relocation_profile";
import { DEFAULT_TRIP_SETTINGS, computeSavedTrip } from "@/lib/calculators/trip_settings";

const session = vi.hoisted(() => ({ value: "" }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: session.value }) }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
const directory = mkdtempSync(path.join(tmpdir(), "vlc-complete-save-"));
vi.stubEnv("E2E_DATABASE_PATH", path.join(directory, "trip.db"));
vi.stubEnv("TURSO_DATABASE_URL", "");
let database: typeof import("./index");
let actions: typeof import("@/app/actions");
const request = { ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72", expectedPlanVersion: 0 };
beforeAll(async () => {
  database = await import("./index");
  await database.initializeDatabase();
  actions = await import("@/app/actions");
  session.value = await (await import("@/lib/auth")).signCookie("Patryk");
});
afterAll(() => { database.client.close(); vi.unstubAllEnvs(); });
beforeEach(async () => {
  const { tripPlan } = await import("./schema");
  const plan = computeSavedTrip(DEFAULT_TRIP_SETTINGS, []);
  await database.db.update(tripPlan).set({ ...plan, previousPlan: null, dayDrivingAllowances: null, planVersion: 0, pinnedAnchors: plan.pinnedAnchors.join(",") });
  await database.client.execute("DELETE FROM trip_overnight_stays");
  await database.client.execute("DELETE FROM trip_checkins");
  await database.client.execute("UPDATE relocation_profile SET vehicle_height_with_box_m = NULL");
  session.value = await (await import("@/lib/auth")).signCookie("Patryk");
});

it("shares saved dated allowances with the other partner and rejects stale replacements", async () => {
  expect(await actions.saveCompleteTripAction({ ...request, dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 720 }] })).toMatchObject({ success: true });
  session.value = await (await import("@/lib/auth")).signCookie("Marlena");
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: {
    dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 720 }], planVersion: 1,
  } } });
  expect(await actions.saveCompleteTripAction({ ...request, dayDrivingAllowances: [] })).toMatchObject({ success: false, error: expect.stringContaining("Reload") });
});

it("keeps the previous complete plan for the other partner after reopening", async () => {
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden", hotelName: "Previous hotel", bookingUrl: "https://example.com/previous" })).toMatchObject({ success: true });
  expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, mainBreakMinutes: 65 })).toMatchObject({ success: true });
  await database.initializeDatabase();
  session.value = await (await import("@/lib/auth")).signCookie("Marlena");
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { previousPlan: {
    settings: { mainBreakMinutes: 60, dayDrivingAllowances: null, dayDepartureTimes: null },
    stays: [{ nodeId: "de-dresden", status: "suggested", hotelName: "Previous hotel", bookingUrl: "https://example.com/previous" }],
  } } } });
});

it("keeps the earlier previous plan when a household settings save leaves the arrival date unchanged", async () => {
  expect(await actions.saveCompleteTripAction({ ...request, mainBreakMinutes: 65 })).toMatchObject({ success: true });
  const state = await actions.getTripStateAction();
  if (!state.success) throw new Error("Trip state unavailable");
  expect(await actions.updateRelocationProfileAction({ expectedPlanVersion: 1, moveDate: state.data.plan.arrivalAt.slice(0, 10), petsCount: 3 })).toMatchObject({ success: true });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { mainBreakMinutes: 65, previousPlan: { settings: { mainBreakMinutes: 60 } } } } });
});

it("captures the previous plan when a household settings save moves the arrival date", async () => {
  expect(await actions.saveCompleteTripAction({ ...request, mainBreakMinutes: 65 })).toMatchObject({ success: true });
  expect(await actions.updateRelocationProfileAction({ expectedPlanVersion: 1, moveDate: "2026-11-07" })).toMatchObject({ success: true });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { arrivalAt: expect.stringMatching(/^2026-11-07/), previousPlan: { settings: { mainBreakMinutes: 65 } } } } });
});

it("restores hotel details and both dated rules through the complete save and rejects a competing restore", async () => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-01T10:00:00+01:00") });
  try {
    expect(await actions.saveCompleteTripAction({ ...request, dayDepartureTimes: [{ date: "2026-11-04", time: "08:00" }], dayDrivingAllowances: [{ date: "2026-11-04", scope: "today", minutes: 600 }], upserts: [{ nightIndex: 1, nodeId: "de-dresden", hotelName: "Restore hotel", bookingUrl: "https://example.com/restore" }] })).toMatchObject({ success: true });
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, dayDepartureTimes: [], dayDrivingAllowances: [], cancelNights: [1] })).toMatchObject({ success: true });
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 2, shouldRestorePrevious: true })).toMatchObject({ success: true });
    expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { planVersion: 3, dayDepartureTimes: [{ date: "2026-11-04", time: "08:00" }], dayDrivingAllowances: [{ date: "2026-11-04", scope: "today", minutes: 600 }] }, stays: [{ hotelName: "Restore hotel", bookingUrl: "https://example.com/restore", status: "suggested" }] } });
    const before = await actions.getTripStateAction();
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 2, shouldRestorePrevious: true })).toMatchObject({ success: false, error: expect.stringContaining("another screen") });
    expect(await actions.getTripStateAction()).toEqual(before);
  } finally { vi.useRealTimers(); }
});

describe("previous plan safety", () => {
  beforeEach(() => { vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-01T10:00:00+01:00") }); });
  afterEach(() => { vi.useRealTimers(); });

  it("keeps the current and previous plan intact when restoring hotel details fails", async () => {
    expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden", hotelName: "Original hotel", bookingUrl: "https://example.com/original" })).toMatchObject({ success: true });
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, cancelNights: [1], mainBreakMinutes: 65 })).toMatchObject({ success: true });
    const before = await actions.getTripStateAction();
    await database.client.execute("CREATE TRIGGER fail_restore BEFORE INSERT ON trip_overnight_stays BEGIN SELECT RAISE(ABORT, 'Synthetic restore failure'); END");
    try {
      expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 2, shouldRestorePrevious: true })).toMatchObject({ success: false });
      expect(await actions.getTripStateAction()).toEqual(before);
    } finally { await database.client.execute("DROP TRIGGER fail_restore"); }
  });

  it("refuses to release or overwrite a current booking through restore", async () => {
    expect(await actions.saveOvernightBookingAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden", hotelName: "Keep booked hotel" })).toMatchObject({ success: true });
    const before = await actions.getTripStateAction();
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, shouldRestorePrevious: true })).toMatchObject({ success: false, error: expect.stringContaining("bookings") });
    expect(await actions.getTripStateAction()).toEqual(before);
  });

  it("restores the previously booked state only after the current booking was explicitly released", async () => {
    expect(await actions.saveOvernightBookingAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden", hotelName: "Saved booking", bookingUrl: "https://example.com/booking" })).toMatchObject({ success: true });
    expect(await actions.cancelOvernightStayAction({ expectedPlanVersion: 1, nightIndex: 1 })).toMatchObject({ success: true });
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 2, shouldRestorePrevious: true })).toMatchObject({ success: true });
    expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { stays: [{ status: "locked", hotelName: "Saved booking", bookingUrl: "https://example.com/booking" }] } });
  });

  it("requires explicit acceptance before restoring a different target arrival", async () => {
    expect(await actions.saveCompleteTripAction({ ...request, arrivalAt: "2026-11-07T15:00:00+01:00" })).toMatchObject({ success: true });
    const before = await actions.getTripStateAction();
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, shouldRestorePrevious: true })).toMatchObject({ success: false, error: expect.stringContaining("Confirm") });
    expect(await actions.getTripStateAction()).toEqual(before);
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, shouldRestorePrevious: true, isArrivalConfirmed: true })).toMatchObject({ success: true, data: { arrivalAt: "2026-11-06T15:00:00+01:00" } });
  });

  it("refuses to restore a released booking whose garage no longer clears the measured vehicle", async () => {
    expect(await actions.updateRelocationProfileAction({ roofBoxFitted: true, vehicleHeightWithBoxM: 1.8 })).toMatchObject({ success: true });
    expect(await actions.saveOvernightBookingAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden", hotelName: "Low garage", garageHeightLimitM: 2 })).toMatchObject({ success: true });
    expect(await actions.cancelOvernightStayAction({ expectedPlanVersion: 1, nightIndex: 1 })).toMatchObject({ success: true });
    expect(await actions.updateRelocationProfileAction({ vehicleHeightWithBoxM: 2.1 })).toMatchObject({ success: true });
    const before = await actions.getTripStateAction();
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 2, shouldRestorePrevious: true })).toMatchObject({ success: false });
    expect(await actions.getTripStateAction()).toEqual(before);
  });

  it("rejects a restore that no longer fits newer recorded progress without replacing either plan", async () => {
    expect(await actions.saveCompleteTripAction({ ...request, arrivalAt: "2026-11-08T15:00:00+01:00" })).toMatchObject({ success: true });
    await database.client.execute("INSERT INTO trip_checkins (node_id, km_from_start, source, at, created_by, route_id, german_connection) VALUES ('de-dresden', 600, 'tap', '2026-11-07T12:00:00+01:00', 'Marlena', 'R1', 'a72')");
    const before = await actions.getTripStateAction();
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, shouldRestorePrevious: true, isArrivalConfirmed: true })).toMatchObject({ success: false });
    expect(await actions.getTripStateAction()).toEqual(before);
  });

  it("adds an empty previous plan to an existing SQLite file and keeps later snapshots on repeated startup", async () => {
    const before = await actions.getTripStateAction();
    await database.client.execute("ALTER TABLE trip_plan DROP COLUMN previous_plan");
    await database.initializeDatabase();
    expect(await actions.getTripStateAction()).toEqual(before);
    expect(await actions.saveCompleteTripAction({ ...request, mainBreakMinutes: 65 })).toMatchObject({ success: true });
    await database.initializeDatabase();
    await database.initializeDatabase();
    expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { previousPlan: { settings: { mainBreakMinutes: 60 }, stays: [] } } } });
  });
});

it("shares a tentative hotel's link without losing day rules", async () => {
  expect(await actions.saveCompleteTripAction({ ...request, upserts: [{ nightIndex: 1, nodeId: "de-dresden", hotelName: "Hotel Łódź", address: "Peñíscola 5", bookingUrl: "https://example.com/reservation?q=%C5%81" }] })).toMatchObject({ success: true });
  session.value = await (await import("@/lib/auth")).signCookie("Marlena");
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { stays: [{ status: "suggested", bookingUrl: "https://example.com/reservation?q=%C5%81" }] } });
});

it("adds the hotel link to an existing SQLite file repeatedly without rewriting a stay", async () => {
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden", hotelName: "Keep this hotel" })).toMatchObject({ success: true });
  const before = await actions.getTripStateAction();
  await database.client.execute("ALTER TABLE trip_overnight_stays DROP COLUMN booking_url");
  await database.initializeDatabase();
  await database.initializeDatabase();
  expect(await actions.getTripStateAction()).toEqual(before);
});

it("refuses a stopping town outside the requested driving time without changing the shared plan", async () => {
  const before = await actions.getTripStateAction();
  expect(await actions.saveCompleteTripAction({ ...request,
    tonightStop: { nightIndex: 1, nodeId: "de-dresden", remainingDrivingMinutes: 1 }, upserts: [{ nightIndex: 1, nodeId: "de-dresden" }],
  })).toMatchObject({ success: false });
  expect(await actions.getTripStateAction()).toEqual(before);
});

it("saves a reachable stopping town without writing progress and refuses its outdated replacement", async () => {
  const payload = { ...request, tonightStop: { nightIndex: 1, nodeId: "de-dresden" }, upserts: [{ nightIndex: 1, nodeId: "de-dresden" }] };
  expect(await actions.saveCompleteTripAction(payload)).toMatchObject({ success: true });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { stays: [{ nodeId: "de-dresden", status: "suggested" }], checkins: [], plan: { planVersion: 1 } } });
  const before = await actions.getTripStateAction();
  expect(await actions.saveCompleteTripAction(payload)).toMatchObject({ success: false, error: expect.stringContaining("Reload") });
  expect(await actions.getTripStateAction()).toEqual(before);
});

it("refuses a different held-town write from the town whose preview was checked", async () => {
  const before = await actions.getTripStateAction();
  expect(await actions.saveCompleteTripAction({ ...request, tonightStop: { nightIndex: 1, nodeId: "de-dresden" }, upserts: [{ nightIndex: 1, nodeId: "de-nuernberg" }] })).toMatchObject({ success: false });
  expect(await actions.getTripStateAction()).toEqual(before);
});

it("does not carry the previous town's hotel link into a replacement held stop", async () => {
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden", hotelName: "Dresden hotel", bookingUrl: "https://example.com/dresden" })).toMatchObject({ success: true });
  expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, upserts: [{ nightIndex: 1, nodeId: "de-nuernberg", hotelName: null, address: null, bookingRef: null }] })).toMatchObject({ success: true });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { stays: [{ nodeId: "de-nuernberg", bookingUrl: null }] } });
});

it.each(["Vault release", "re-plan release"])("does not revive released hotel details when holding the same town after %s", async release => {
  const { persistTransition } = await import("@/components/transit/replan_persistence");
  const empty = { settings: DEFAULT_TRIP_SETTINGS, heldStays: [] };
  const held = { ...empty, heldStays: [{ nightIndex: 1, nodeId: "de-dresden" }] };
  vi.stubGlobal("navigator", { onLine: true });
  try {
    expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden",
      hotelName: "Released hotel", address: "Old address", phone: "+49351123456", bookingRef: "OLD-69",
      bookingUrl: "https://example.com/released-reservation", nightRateEur: 120, parkingFeeEur: 15,
      garageHeightLimitM: 2.5, parkingSecurityType: "enclosed_barrier", notes: "Old hotel notes",
    })).toMatchObject({ success: true });
    const released = release === "Vault release"
      ? await actions.cancelOvernightStayAction({ expectedPlanVersion: 1, nightIndex: 1 })
      : await persistTransition(held, empty, 1);
    expect(released).toMatchObject({ success: true });
    expect(await persistTransition(empty, held, 2)).toMatchObject({ success: true });
    expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { stays: [{
      nightIndex: 1, nodeId: "de-dresden", status: "suggested", hotelName: null, address: null, phone: null,
      bookingRef: null, bookingUrl: null, nightRateEur: null, parkingFeeEur: null, garageHeightLimitM: null,
      parkingSecurityType: null, notes: null,
    }] } });
  } finally { vi.unstubAllGlobals(); }
});

it("keeps both dated rules and hotel details when a tentative hotel becomes booked", async () => {
  const { tripPlan } = await import("./schema");
  await database.db.update(tripPlan).set({ dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 600 }], dayDepartureTimes: [{ date: "2026-11-04", time: "09:30" }] });
  const hotel = { nightIndex: 1, nodeId: "de-dresden", hotelName: "Hotel Łódź", address: "Peñíscola 5", bookingUrl: "https://example.com/reservation" };
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: 0, ...hotel })).toMatchObject({ success: true });
  expect(await actions.saveOvernightBookingAction({ expectedPlanVersion: 1, ...hotel })).toMatchObject({ success: true });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { stays: [{ ...hotel, status: "locked" }], plan: {
    dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 600 }], dayDepartureTimes: [{ date: "2026-11-04", time: "09:30" }],
  } } });
  const before = await actions.getTripStateAction();
  expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 2, tonightStop: { nightIndex: 1, nodeId: "de-nuernberg" }, upserts: [{ nightIndex: 1, nodeId: "de-nuernberg" }] })).toMatchObject({ success: false });
  expect(await actions.getTripStateAction()).toEqual(before);
});

it("keeps the stored allowances when a direct save leaves them out", async () => {
  const rules = [{ date: "2026-11-03", scope: "today", minutes: 360 }];
  expect(await actions.saveCompleteTripAction({ ...request, dayDrivingAllowances: rules })).toMatchObject({ success: true });
  expect(await actions.saveTripSettingsAction({ ...request, expectedPlanVersion: 1 })).toMatchObject({ success: true });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { dayDrivingAllowances: rules, planVersion: 2 } } });
});

it("rejects an allowance whose remaining route cannot meet the arrival, leaving rules and progress intact", async () => {
  const { tripCheckins } = await import("./schema");
  await database.db.insert(tripCheckins).values({ kmFromStart: 300, source: "tap", at: "2026-11-06T14:50:00+01:00", createdBy: "Patryk", routeId: "R1", germanConnection: "a72" });
  const before = await actions.getTripStateAction();
  try {
    expect(await actions.saveCompleteTripAction({ ...request, dayDrivingAllowances: [{ date: "2026-11-06", scope: "today", minutes: 720 }] })).toMatchObject({ success: false });
    expect(await actions.getTripStateAction()).toEqual(before);
  } finally { await database.client.execute("DELETE FROM trip_checkins"); }
});

it("adds the allowance column to an existing local file without changing its plan or held stop", async () => {
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden", hotelName: "Keep this hotel" })).toMatchObject({ success: true });
  const before = await actions.getTripStateAction();
  await database.client.execute("ALTER TABLE trip_plan DROP COLUMN day_driving_allowances");
  await database.initializeDatabase();
  expect(await actions.getTripStateAction()).toEqual(before);
  expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, dayDrivingAllowances: [{ date: "2026-11-04", scope: "remaining", minutes: 720 }] })).toMatchObject({ success: true });
  await database.initializeDatabase();
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: {
    dayDrivingAllowances: [{ date: "2026-11-04", scope: "remaining", minutes: 720 }], planVersion: 2,
  } } });
});

describe("departure exceptions", () => {
  const tomorrow = [{ date: "2026-11-04", time: "09:30" }];
  afterEach(() => { vi.useRealTimers(); });

  it("shares a saved departure time with the other partner and keeps it when a direct save leaves it out", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-01T10:00:00+01:00") });
    expect(await actions.saveCompleteTripAction({ ...request, dayDepartureTimes: tomorrow })).toMatchObject({ success: true });
    session.value = await (await import("@/lib/auth")).signCookie("Marlena");
    expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { dayDepartureTimes: tomorrow, planVersion: 1 } } });
    expect(await actions.saveTripSettingsAction({ ...request, expectedPlanVersion: 1, mainBreakMinutes: 65 })).toMatchObject({ success: true });
    expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { dayDepartureTimes: tomorrow, planVersion: 2 } } });
  });

  it("rejects a departure time for a date that has already begun, leaving the plan unchanged", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-04T08:00:00+01:00") });
    const before = await actions.getTripStateAction();
    expect(await actions.saveCompleteTripAction({ ...request, dayDepartureTimes: tomorrow })).toMatchObject({ success: false, error: expect.stringContaining("departure time") });
    expect(await actions.getTripStateAction()).toEqual(before);
  });

  it("rejects a departure time that would drop a held stop, leaving the stop and plan unchanged", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-01T10:00:00+01:00") });
    const noon = { ...request, departureAt: "2026-11-03T12:00:00+01:00", pinnedAnchors: ["departure", "arrival"] };
    expect(await actions.saveCompleteTripAction(noon)).toMatchObject({ success: true });
    expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: 1, nightIndex: 3, nodeId: "fr-beziers", hotelName: "Held hotel" })).toMatchObject({ success: true });
    const before = await actions.getTripStateAction();
    expect(await actions.saveCompleteTripAction({ ...noon, expectedPlanVersion: 2, dayDepartureTimes: [{ date: "2026-11-06", time: "13:00" }] })).toMatchObject({ success: false, error: expect.stringContaining("departure time") });
    expect(await actions.getTripStateAction()).toEqual(before);
  });

  it("adds the departure-time column to an existing local file without changing its plan", async () => {
    vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-01T10:00:00+01:00") });
    expect(await actions.saveCompleteTripAction({ ...request, dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 360 }] })).toMatchObject({ success: true });
    const before = await actions.getTripStateAction();
    await database.client.execute("ALTER TABLE trip_plan DROP COLUMN day_departure_times");
    await database.initializeDatabase();
    expect(await actions.getTripStateAction()).toEqual(before);
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, dayDepartureTimes: tomorrow })).toMatchObject({ success: true });
    await database.initializeDatabase();
    expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: {
      dayDepartureTimes: tomorrow, dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 360 }], planVersion: 2,
    } } });
  });
});

it("rolls back settings and earlier hotel writes when a later stay write fails", async () => {
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden", hotelName: "Original hotel", bookingRef: "KEEP-66", nightRateEur: 135 })).toMatchObject({ success: true });
  await database.client.execute(`CREATE TRIGGER fail_second_stay BEFORE INSERT ON trip_overnight_stays WHEN NEW.night_index = 2 BEGIN SELECT RAISE(ABORT, 'Synthetic disk write failure'); END`);
  const before = await actions.getTripStateAction();
  try {
    expect(await actions.saveCompleteTripAction({ ...request, expectedPlanVersion: 1, mainBreakMinutes: 65,
      dayDrivingAllowances: [{ date: "2026-11-03", scope: "today", minutes: 720 }], cancelNights: [], upserts: [
      { nightIndex: 1, nodeId: "de-nuernberg", hotelName: null, bookingRef: null, nightRateEur: null }, { nightIndex: 2, nodeId: "fr-mulhouse" },
    ] })).toMatchObject({ success: false });
    expect(await actions.getTripStateAction()).toEqual(before);
  } finally { await database.client.execute("DROP TRIGGER fail_second_stay"); }
});

it("allows only one of two concurrent saves based on the same plan", async () => {
  const results = await Promise.all([
    actions.saveCompleteTripAction({ ...request, mainBreakMinutes: 65 }),
    actions.saveCompleteTripAction({ ...request, mainBreakMinutes: 70 }),
  ]);
  expect(results.filter(result => result.success)).toHaveLength(1);
  expect(results.filter(result => !result.success)).toEqual([{ success: false, error: "The trip was changed on another screen. Reload to see the latest plan before saving." }]);
});

it("keeps the route explanation when both the route and plan version are outdated", async () => {
  expect(await actions.saveTripSettingsAction({ ...request, entryLeg: "PL_A2" })).toMatchObject({ success: true });
  const before = await actions.getTripStateAction();
  expect(await actions.saveTripSettingsAction(request)).toEqual({ success: false, error: "The route was changed by your partner. Reload to see the current route." });
  expect(await actions.getTripStateAction()).toEqual(before);
});

it("can read a consistent shared plan while another transaction holds the write reservation", async () => {
  const writer = await database.client.transaction("write");
  try {
    expect(await actions.getTripStateAction()).toMatchObject({ success: true });
  } finally { await writer.rollback(); }
});

it("requires a current version on every direct plan or stay writer", async () => {
  await actions.saveTripSettingsAction({ ...request, mainBreakMinutes: 65 });
  const writers = [
    () => actions.saveCompleteTripAction(request),
    () => actions.upsertOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden" }),
    () => actions.saveOvernightBookingAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden" }),
    () => actions.lockOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1 }),
    () => actions.cancelOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1 }),
    () => actions.upgradeTripConnectionAction({ expectedPlanVersion: 0, expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72" }),
    () => actions.updateRelocationProfileAction({ expectedPlanVersion: 0, moveDate: "2026-11-07" }),
    () => actions.saveSetupCoreAction({ expectedPlanVersion: 0, moveDate: "2026-11-07", originCity: "Warsaw", destinationCity: "Valencia" }),
    () => actions.saveRelocationProfileAction({ ...DEFAULT_RELOCATION_PROFILE, expectedPlanVersion: 0, moveDate: "2026-11-07" }),
    () => actions.completeOnboardingAction({ expectedPlanVersion: 0, moveDate: "2026-11-07" }),
  ];
  const before = await actions.getTripStateAction();
  for (const write of writers) expect(await write()).toMatchObject({ success: false, error: expect.stringContaining("Reload") });
  expect(await actions.getTripStateAction()).toEqual(before);
  expect(await actions.saveTripSettingsAction({ ...DEFAULT_TRIP_SETTINGS, expectedRouteId: "R1", expectedEntryLeg: "PL_S8_A4", expectedConnection: "a72" })).toMatchObject({ success: false, fieldErrors: { expectedPlanVersion: expect.any(Array) } });
  expect(await actions.upsertOvernightStayAction({ nightIndex: 1, nodeId: "de-dresden" })).toMatchObject({ success: false, fieldErrors: { expectedPlanVersion: expect.any(Array) } });
  expect(await actions.updateRelocationProfileAction({ moveDate: "2026-11-07" })).toMatchObject({ success: false, fieldErrors: { expectedPlanVersion: expect.any(Array) } });
});

it("adds version zero to an existing file without rewriting stays and preserves later versions on startup", async () => {
  expect(await actions.upsertOvernightStayAction({ expectedPlanVersion: 0, nightIndex: 1, nodeId: "de-dresden", hotelName: "Migration hotel", bookingRef: "KEEP-MIGRATION" })).toMatchObject({ success: true });
  const before = await actions.getTripStateAction();
  await database.client.execute("ALTER TABLE trip_plan DROP COLUMN plan_version");
  await database.initializeDatabase();
  expect(await actions.getTripStateAction()).toEqual(before.success ? { ...before, data: { ...before.data, plan: { ...before.data.plan, planVersion: 0 } } } : before);
  expect(await actions.saveTripSettingsAction(request)).toMatchObject({ success: true, data: { planVersion: 1 } });
  await database.initializeDatabase();
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { planVersion: 1 } } });
});

it("rejects the other partner's same-route stale settings and direct stay writes", async () => {
  expect(await actions.saveTripSettingsAction({ ...request, mainBreakMinutes: 65 })).toMatchObject({ success: true });
  session.value = await (await import("@/lib/auth")).signCookie("Marlena");
  expect(await actions.saveTripSettingsAction(request)).toMatchObject({ success: false, error: expect.stringContaining("Reload") });
  expect(await actions.upsertOvernightStayAction({ nightIndex: 1, nodeId: "de-dresden", expectedPlanVersion: 0 })).toMatchObject({ success: false, error: expect.stringContaining("Reload") });
  expect(await actions.getTripStateAction()).toMatchObject({ success: true, data: { plan: { mainBreakMinutes: 65, planVersion: 1, updatedBy: "Patryk" }, stays: [] } });
});

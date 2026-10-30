import { db } from "./index";
import { tripPlan, tripOvernightStays, relocationProfile, milestones } from "./schema";
import { eq, and, inArray } from "drizzle-orm";
import { computeSavedTrip, DEFAULT_TRIP_SETTINGS, tripSettingsSchema } from "@/lib/calculators/trip_settings";
import { composeRoute } from "@/lib/routes/route_catalog";
import { planTrip } from "@/lib/calculators/trip_planner";

export function readTripSettings(row: typeof tripPlan.$inferSelect) {
  const fields = Object.fromEntries(Object.keys(tripSettingsSchema.shape).map(key => [key, row[key as keyof typeof row]]));
  return tripSettingsSchema.parse({ ...fields, pinnedAnchors: row.pinnedAnchors.split(","), speedCapKmh: row.speedCapKmh ?? undefined });
}

export async function getSavedTrip() {
  const plan = await db.query.tripPlan.findFirst();
  if (!plan) throw new Error("Household trip plan has not been initialized");
  return plan;
}

/** Inserts defaults once; repeat startup never resets the household's choices. `syncMoveDate: false` keeps it purely additive (remote DBs). */
export async function bootstrapTripPersistence({ syncMoveDate = true } = {}) {
  const plan = computeSavedTrip(DEFAULT_TRIP_SETTINGS, []);
  await db.transaction(async tx => {
    const inserted = await tx.insert(tripPlan).values({ ...plan, id: 1, pinnedAnchors: plan.pinnedAnchors.join(","), updatedAt: new Date().toISOString() }).onConflictDoNothing().returning();
    if (inserted.length && syncMoveDate) await tx.update(relocationProfile).set({ moveDate: plan.arrivalAt.slice(0, 10) });
  });
}

export async function generateTripMilestones() {
  const saved = await getSavedTrip();
  const settings = readTripSettings(saved);
  const route = composeRoute(settings.activeRouteId, settings.entryLeg, settings.germanConnection);
  const anchors = Object.fromEntries(settings.pinnedAnchors.map(pin => [pin === "days" ? pin : `${pin}At`, pin === "days" ? settings.days : settings[`${pin}At`]]));
  const stays = await db.select().from(tripOvernightStays).where(eq(tripOvernightStays.status, "locked"));
  const plan = planTrip({ route, anchors, limits: settings, lockedStays: stays });
  return plan.days.map((day, index) => {
    const end = route.nodes.find(node => node.id === day.overnightNodeId) ?? route.nodes[route.nodes.length - 1];
    return { phase: "Phase 3: Road & Pet Transit", phaseId: 3, track: "road_trip", title: `Trip day ${index + 1}: ${end.name}`,
      targetDate: day.date, location: end.name, status: "pending", priority: "high", assignedTo: "Patryk",
      description: `Planned arrival ${day.endAt}. Overnight town suggestion only; no hotel booking or parking clearance verified.`, icsUid: `trip-day-${index + 1}` };
  });
}

/** Replaces only the four recognizable legacy sample milestones, preserving user tasks and completion. */
export async function migrateTripMilestonesIfNeeded() {
  const titles = ["Route A Leg 1: Warsaw ➔ Nuremberg (780 km, secure garage)", "Route A Leg 2: Nuremberg ➔ Valence (730 km, gated hotel)",
    "Route A Leg 3: Valence ➔ Girona (620 km, CCTV monitored garage)", "Route A Leg 4: Girona ➔ Valencia (450 km toll-free AP-7)"];
  const samples = await db.select().from(milestones).where(and(inArray(milestones.title, titles), eq(milestones.track, "road_trip"), eq(milestones.status, "pending")));
  if (!samples.length) return;
  const generated = await generateTripMilestones();
  await db.transaction(async tx => {
    await tx.delete(milestones).where(inArray(milestones.id, samples.map(row => row.id)));
    for (const row of generated) await tx.insert(milestones).values(row);
  });
}

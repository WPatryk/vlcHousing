import { readTripSettings } from "@/db/trip_persistence";
import { tripPlan, tripOvernightStays } from "@/db/schema";
import { db, initializeDatabase } from "@/db";
import { milestones, petTransitSteps, relocationExpenses } from "@/db/schema";
import { CommandCenterApp } from "@/components/CommandCenterApp";
import { normalizeRelocationProfile } from "@/lib/calculators/relocation_profile";
import { asc, eq } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await initializeDatabase();

  const [allMilestones, allPetSteps, allExpenses, dbProfile] = await Promise.all([
    db.select().from(milestones).orderBy(asc(milestones.targetDate)),
    db.select().from(petTransitSteps).orderBy(asc(petTransitSteps.sortOrder)),
    db.select().from(relocationExpenses).orderBy(asc(relocationExpenses.id)),
    db.query.relocationProfile.findFirst(),
  ]);

  // The saved trip still supplies the arrival/departure anchors used by Pets, Papers and the header
  // countdown; step 1 of docs/casita/ROADMAP.md replaces it with a plain arrival date.
  const [[trip], lockedStays] = await db.batch([
    db.select().from(tripPlan),
    db.select().from(tripOvernightStays).where(eq(tripOvernightStays.status, "locked")),
  ]);
  if (!trip) throw new Error("Household trip is missing");
  const profile = normalizeRelocationProfile({ ...dbProfile, departureAt: trip.departureAt, arrivalAt: trip.arrivalAt });

  return (
    <CommandCenterApp
      milestones={allMilestones}
      petSteps={allPetSteps}
      expenses={allExpenses}
      initialProfile={profile}
      planVersion={trip.planVersion}
      tripCostSettings={{ settings: readTripSettings(trip), lockedStays }}
    />
  );
}

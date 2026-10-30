import { readTripSettings } from "@/db/trip_persistence";
import { tripPlan, tripCheckins, tripOvernightStays } from "@/db/schema";
import { db, initializeDatabase } from "@/db";
import {
  properties,
  cargoBoxes,
  milestones,
  petTransitSteps,
  relocationExpenses,
  neighborhoods,
  warsawApartmentItems,
  transitLogs,
  transitReceipts,
  relocationProfile,
} from "@/db/schema";
import { CommandCenterApp } from "@/components/CommandCenterApp";
import { normalizeRelocationProfile } from "@/lib/calculators/relocation_profile";
import { asc, desc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await initializeDatabase();

  const [
    allProperties,
    allCargoBoxes,
    allMilestones,
    allPetSteps,
    allExpenses,
    allNeighborhoods,
    allWarsawItems,
    allTransitLogs,
    allTransitReceipts,
    dbProfile,
  ] = await Promise.all([
    db.select().from(properties).orderBy(desc(properties.createdAt)),
    db.select().from(cargoBoxes).orderBy(asc(cargoBoxes.id)),
    db.select().from(milestones).orderBy(asc(milestones.targetDate)),
    db.select().from(petTransitSteps).orderBy(asc(petTransitSteps.sortOrder)),
    db.select().from(relocationExpenses).orderBy(asc(relocationExpenses.id)),
    db.select().from(neighborhoods).orderBy(asc(neighborhoods.name)),
    db.select().from(warsawApartmentItems).orderBy(asc(warsawApartmentItems.room), asc(warsawApartmentItems.id)),
    db.select().from(transitLogs).orderBy(asc(transitLogs.legNumber), asc(transitLogs.id)),
    db.select().from(transitReceipts).orderBy(desc(transitReceipts.timestamp)),
    db.query.relocationProfile.findFirst(),
  ]);

  const [[trip], tripStays, allTripCheckins] = await db.batch([
    db.select().from(tripPlan), db.select().from(tripOvernightStays).orderBy(asc(tripOvernightStays.nightIndex)),
    db.select().from(tripCheckins).orderBy(asc(tripCheckins.id)),
  ]);
  if (!trip) throw new Error("Household trip is missing");
  const profile = normalizeRelocationProfile({ ...dbProfile, departureAt: trip.departureAt, arrivalAt: trip.arrivalAt });

  return (
    <CommandCenterApp
      properties={allProperties}
      cargoBoxes={allCargoBoxes}
      milestones={allMilestones}
      petSteps={allPetSteps}
      expenses={allExpenses}
      neighborhoods={allNeighborhoods}
      warsawItems={allWarsawItems}
      transitLogs={allTransitLogs}
      transitReceipts={allTransitReceipts}
      initialProfile={profile}
      planVersion={trip.planVersion}
      tripCostSettings={{ settings: readTripSettings(trip), lockedStays: tripStays.filter((stay) => stay.status === "locked") }}
      tripStays={tripStays}
      tripCheckins={allTripCheckins}
    />
  );
}

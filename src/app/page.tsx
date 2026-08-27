import { db, initializeDatabase } from "@/db";
import {
  properties,
  cargoBoxes,
  milestones,
  petTransitSteps,
  relocationExpenses,
  neighborhoods,
} from "@/db/schema";
import { CommandCenterApp } from "@/components/CommandCenterApp";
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
  ] = await Promise.all([
    db.select().from(properties).orderBy(desc(properties.createdAt)),
    db.select().from(cargoBoxes).orderBy(asc(cargoBoxes.id)),
    db.select().from(milestones).orderBy(asc(milestones.targetDate)),
    db.select().from(petTransitSteps).orderBy(asc(petTransitSteps.sortOrder)),
    db.select().from(relocationExpenses).orderBy(asc(relocationExpenses.id)),
    db.select().from(neighborhoods).orderBy(asc(neighborhoods.name)),
  ]);

  return (
    <CommandCenterApp
      properties={allProperties}
      cargoBoxes={allCargoBoxes}
      milestones={allMilestones}
      petSteps={allPetSteps}
      expenses={allExpenses}
      neighborhoods={allNeighborhoods}
    />
  );
}

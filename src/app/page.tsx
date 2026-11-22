import { db, initializeDatabase } from "@/db";
import { milestones, petTransitSteps, relocationExpenses } from "@/db/schema";
import { CommandCenterApp } from "@/components/CommandCenterApp";
import { normalizeRelocationProfile } from "@/lib/calculators/relocation_profile";
import { asc } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await initializeDatabase();

  const [allMilestones, allPetSteps, allExpenses, dbProfile] = await Promise.all([
    db.select().from(milestones).orderBy(asc(milestones.targetDate)),
    db.select().from(petTransitSteps).orderBy(asc(petTransitSteps.sortOrder)),
    db.select().from(relocationExpenses).orderBy(asc(relocationExpenses.id)),
    db.query.relocationProfile.findFirst(),
  ]);

  return (
    <CommandCenterApp
      milestones={allMilestones}
      petSteps={allPetSteps}
      expenses={allExpenses}
      initialProfile={normalizeRelocationProfile(dbProfile)}
    />
  );
}

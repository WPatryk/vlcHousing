import { db, initializeDatabase } from "@/db";
import { milestones, moneyCategories, moneyExpenseChanges, moneyExpenses, petTransitSteps, relocationExpenses } from "@/db/schema";
import { CommandCenterApp } from "@/components/CommandCenterApp";
import { normalizeRelocationProfile } from "@/lib/calculators/relocation_profile";
import { daysBefore, madridDate, QUICK_CHIP_WINDOW_DAYS, quickCategoryIds } from "@/lib/money/expense_rules";
import { serverNow } from "@/lib/server_clock";
import { asc, desc, gte, inArray } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  await initializeDatabase();
  const today = madridDate(serverNow());

  const [allMilestones, allPetSteps, allExpenses, dbProfile, categories, recentExpenses] = await Promise.all([
    db.select().from(milestones).orderBy(asc(milestones.targetDate)),
    db.select().from(petTransitSteps).orderBy(asc(petTransitSteps.sortOrder)),
    db.select().from(relocationExpenses).orderBy(asc(relocationExpenses.id)),
    db.query.relocationProfile.findFirst(),
    db.select().from(moneyCategories).orderBy(asc(moneyCategories.sortOrder)),
    db.select().from(moneyExpenses).where(gte(moneyExpenses.spentOn, daysBefore(today, QUICK_CHIP_WINDOW_DAYS)))
      .orderBy(desc(moneyExpenses.spentOn), desc(moneyExpenses.id)),
  ]);
  const monthExpenses = recentExpenses.filter((expense) => expense.spentOn.startsWith(today.slice(0, 7)));
  const changes = monthExpenses.length
    ? await db.select().from(moneyExpenseChanges).where(inArray(moneyExpenseChanges.expenseId, monthExpenses.map((expense) => expense.id))).orderBy(asc(moneyExpenseChanges.id))
    : [];
  const groupOrder = new Map(categories.filter((category) => !category.parentId).map((group) => [group.id, group.sortOrder]));
  const visibleSubcategoryIds = categories
    .filter((category) => category.parentId && !category.isHidden)
    .sort((a, b) => groupOrder.get(a.parentId!)! - groupOrder.get(b.parentId!)! || a.sortOrder - b.sortOrder)
    .map((category) => category.id);

  return (
    <CommandCenterApp
      milestones={allMilestones}
      petSteps={allPetSteps}
      expenses={allExpenses}
      initialProfile={normalizeRelocationProfile(dbProfile)}
      money={{ today, categories, expenses: monthExpenses, changes, quickCategoryIds: quickCategoryIds(recentExpenses, visibleSubcategoryIds, today) }}
    />
  );
}

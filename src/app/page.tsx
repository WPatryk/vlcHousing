import { db, initializeDatabase } from "@/db";
import { copyPlanForwardIfNeeded } from "@/db/money_plan";
import { addDueBillsAndListReminders } from "@/db/money_bills";
import { milestones, moneyBalanceChecks, moneyCategories, moneyClosedMonths, moneyExpenseChanges, moneyExpenses, moneyHistory, moneyIncomeEntries, moneyIncomeSetups, moneyIncomeSplit, moneyOpeningBalance, moneyPaybacks, moneyPlan, moneySettleChanges, moneyWarsawRent, petTransitSteps } from "@/db/schema";
import { CommandCenterApp } from "@/components/CommandCenterApp";
import { normalizeRelocationProfile } from "@/lib/calculators/relocation_profile";
import { daysBefore, madridDate, QUICK_CHIP_WINDOW_DAYS, quickCategoryIds } from "@/lib/money/expense_rules";
import { addMonths, chooseMonth, inheritedPlan } from "@/lib/money/month_budget";
import { DEFAULT_SPLIT_BASIS, monthContributionCents } from "@/lib/money/contributions";
import { balanceCheckRows } from "@/lib/money/balance_checks";
import { incomeRateDate, nbpRate } from "@/lib/money/nbp_rate";
import { serverNow } from "@/lib/server_clock";
import { and, asc, desc, eq, gte, inArray, lte, max, min, ne } from "drizzle-orm";

export const dynamic = "force-dynamic";

const INCOME_MONTHS_BACK = 12;

// Each setup step is a round trip to the remote database, so a server instance runs it once, not on every page load.
let databaseReady: Promise<void> | undefined;

export default async function HomePage({ searchParams }: { searchParams: Promise<{ month?: string; tab?: string }> }) {
  await (databaseReady ??= initializeDatabase().catch((error) => {
    databaseReady = undefined;
    throw error;
  }));
  const { month: requestedMonth, tab } = await searchParams;
  const today = madridDate(serverNow());
  await copyPlanForwardIfNeeded(today.slice(0, 7));
  const { bills, billReminders } = await addDueBillsAndListReminders(today);
  const [[{ firstExpenseOn }], [{ firstPlanMonth }], [{ firstHistoryMonth, lastHistoryMonth }]] = await Promise.all([
    db.select({ firstExpenseOn: min(moneyExpenses.spentOn) }).from(moneyExpenses),
    db.select({ firstPlanMonth: min(moneyPlan.month) }).from(moneyPlan),
    db.select({ firstHistoryMonth: min(moneyHistory.month), lastHistoryMonth: max(moneyHistory.month) }).from(moneyHistory),
  ]);
  const months = chooseMonth(requestedMonth, today, [firstPlanMonth, firstExpenseOn?.slice(0, 7), firstHistoryMonth].filter(Boolean).sort()[0] ?? undefined);
  const isHistoryMonth = !!firstHistoryMonth && !!lastHistoryMonth && months.month >= firstHistoryMonth && months.month <= lastHistoryMonth;
  const history = isHistoryMonth
    ? await db.select({ categoryId: moneyHistory.categoryId, amountCents: moneyHistory.amountCents }).from(moneyHistory).where(eq(moneyHistory.month, months.month))
    : [];
  if (tab === "money" && !isHistoryMonth) await copyPlanForwardIfNeeded(months.month);
  const planRows = await db.select().from(moneyPlan).orderBy(asc(moneyPlan.month));

  const [allMilestones, allPetSteps, personalExpenses, closedMonths, openingBalance, paybacks, dbProfile, categories, recentExpenses, monthExpenses, incomeSetups, incomeEntries, [split], warsawRent, settleChanges, balanceChecks, jointExpenses] = await Promise.all([
    db.select().from(milestones).orderBy(asc(milestones.targetDate)),
    db.select().from(petTransitSteps).orderBy(asc(petTransitSteps.sortOrder)),
    db.select().from(moneyExpenses).where(and(ne(moneyExpenses.paidBy, "joint"), eq(moneyExpenses.isDeleted, false))),
    db.select().from(moneyClosedMonths),
    db.select().from(moneyOpeningBalance).orderBy(asc(moneyOpeningBalance.owedOn)),
    db.select().from(moneyPaybacks).orderBy(asc(moneyPaybacks.paidOn), asc(moneyPaybacks.id)),
    db.query.relocationProfile.findFirst(),
    db.select().from(moneyCategories).orderBy(asc(moneyCategories.sortOrder)),
    db.select().from(moneyExpenses).where(gte(moneyExpenses.spentOn, daysBefore(today, QUICK_CHIP_WINDOW_DAYS)))
      .orderBy(desc(moneyExpenses.spentOn), desc(moneyExpenses.id)),
    db.select().from(moneyExpenses).where(and(gte(moneyExpenses.spentOn, `${months.month}-01`), lte(moneyExpenses.spentOn, `${months.month}-31`)))
      .orderBy(desc(moneyExpenses.spentOn), desc(moneyExpenses.id)),
    db.select().from(moneyIncomeSetups).orderBy(asc(moneyIncomeSetups.person), asc(moneyIncomeSetups.validFrom)),
    db.select().from(moneyIncomeEntries).orderBy(asc(moneyIncomeEntries.month)),
    db.select().from(moneyIncomeSplit),
    db.select().from(moneyWarsawRent).orderBy(asc(moneyWarsawRent.validFrom)),
    db.select().from(moneySettleChanges).orderBy(asc(moneySettleChanges.id)),
    db.select().from(moneyBalanceChecks),
    db.select({ spentOn: moneyExpenses.spentOn, amountCents: moneyExpenses.amountCents, paidBy: moneyExpenses.paidBy, isDeleted: moneyExpenses.isDeleted })
      .from(moneyExpenses).where(and(eq(moneyExpenses.paidBy, "joint"), eq(moneyExpenses.isDeleted, false))),
  ]);
  const profile = normalizeRelocationProfile(dbProfile);
  const firstSettleMonth = [...openingBalance.map((row) => row.owedOn), ...paybacks.map((row) => row.paidOn), ...personalExpenses.map((row) => row.spentOn)]
    .map((date) => date.slice(0, 7)).sort()[0];
  const incomeMonths = chooseMonth(requestedMonth, today, addMonths(today.slice(0, 7), -INCOME_MONTHS_BACK));
  const [closed, latestRate, prefillRate] = await Promise.all([
    db.query.moneyClosedMonths.findFirst({ where: eq(moneyClosedMonths.month, incomeMonths.month) }),
    nbpRate(today),
    nbpRate(incomeRateDate(incomeMonths.month, today)),
  ]);
  const changes = monthExpenses.length
    ? await db.select().from(moneyExpenseChanges).where(inArray(moneyExpenseChanges.expenseId, monthExpenses.map((expense) => expense.id))).orderBy(asc(moneyExpenseChanges.id))
    : [];
  const balanceRows = balanceCheckRows(balanceChecks, jointExpenses);
  const lastCheckMonth = balanceRows.at(-1)?.checkedOn.slice(0, 7);
  const suggestionMonths: string[] = [];
  for (let month = lastCheckMonth && addMonths(lastCheckMonth, 1); month && month <= today.slice(0, 7); month = addMonths(month, 1)) suggestionMonths.push(month);
  const paidInSuggestions = latestRate && suggestionMonths.map((month) => {
    const closedMonth = closedMonths.find((row) => row.month === month);
    return { month, cents: monthContributionCents({
      month, basis: split?.basis ?? DEFAULT_SPLIT_BASIS, setups: incomeSetups, entries: incomeEntries, warsawRent, rate: latestRate.rate,
      closedShares: closedMonth && { Patryk: closedMonth.patrykShare, Marlena: closedMonth.marlenaShare },
      planCents: inheritedPlan(month, planRows).reduce((sum, row) => sum + row.amountCents, 0),
    }) };
  });
  const groupOrder = new Map(categories.filter((category) => !category.parentId).map((group) => [group.id, group.sortOrder]));
  const visibleSubcategoryIds = categories
    .filter((category) => category.parentId && !category.isHidden)
    .sort((a, b) => groupOrder.get(a.parentId!)! - groupOrder.get(b.parentId!)! || a.sortOrder - b.sortOrder)
    .map((category) => category.id);

  return (
    <CommandCenterApp
      milestones={allMilestones}
      petSteps={allPetSteps}
      initialProfile={profile}
      money={{
        today, ...months, plan: inheritedPlan(months.month, planRows), categories, expenses: monthExpenses, changes,
        quickCategoryIds: quickCategoryIds(recentExpenses, visibleSubcategoryIds, today),
        history: isHistoryMonth ? history : undefined, bills, billReminders,
      }}
      income={{
        ...incomeMonths, setups: incomeSetups, entries: incomeEntries, latestRate, prefillRate,
        splitBasis: split?.basis ?? DEFAULT_SPLIT_BASIS, warsawRent,
        closed: closed && {
          basis: closed.basis, monthCount: closed.monthCount, closedBy: closed.closedBy, closedAt: closed.closedAt,
          averageNetCents: { Patryk: closed.patrykAverageNetCents, Marlena: closed.marlenaAverageNetCents },
          shares: { Patryk: closed.patrykShare, Marlena: closed.marlenaShare },
        },
        planCents: inheritedPlan(incomeMonths.month, planRows).reduce((sum, row) => sum + row.amountCents, 0),
        balance: { today, checks: balanceRows, paidInSuggestions },
      }}
      settle={{
        ...chooseMonth(requestedMonth, today, firstSettleMonth), expenses: personalExpenses, openingBalance, paybacks, changes: settleChanges,
        closed: closedMonths.map((row) => ({ month: row.month, shares: { Patryk: row.patrykShare, Marlena: row.marlenaShare } })),
      }}
    />
  );
}

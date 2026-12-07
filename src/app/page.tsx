import { db, ensureDatabaseReady } from "@/db";
import { copyPlanForwardIfNeeded } from "@/db/money_plan";
import { addDueBillsAndListReminders } from "@/db/money_bills";
import { moneyBalanceChecks, moneyCategories, moneyClosedMonths, moneyContributionPaymentChanges, moneyContributionPayments, moneyExpenseChanges, moneyExpenses, moneyHistory, moneyIncomeEntries, moneyIncomeSetups, moneyIncomeSplit, moneyJointDebtChanges, moneyJointDebts, moneyOpeningBalance, moneyPaybacks, moneyPlan, moneySettleChanges, moneyWarsawRent, paperItems, papers, pets, petTransitSteps, shoppingThings, todoItems, todos, events, ideas, restaurants, films } from "@/db/schema";
import { CommandCenterApp } from "@/components/CommandCenterApp";
import { daysBefore, madridDate, QUICK_CHIP_WINDOW_DAYS, quickCategoryIds } from "@/lib/money/expense_rules";
import { chooseMonth, firstIncomeMonth, inheritedPlan, isMonthBetween, monthsAfter, planTotalCents } from "@/lib/money/month_budget";
import { findSignedInPartner } from "@/lib/signed_in_partner";
import { DEFAULT_SPLIT_BASIS, monthContributionCents } from "@/lib/money/contributions";
import { balanceCheckRows } from "@/lib/money/balance_checks";
import { openThingsTotalCents } from "@/lib/shopping/things";
import { incomeRateDate, nbpRate } from "@/lib/money/nbp_rate";
import { serverNow } from "@/lib/server_clock";
import { CAT_FLIGHT_DATE } from "@/lib/calculators/pet_transit_compliance";
import { and, asc, desc, eq, gt, gte, inArray, lte, max, min, ne } from "drizzle-orm";

export const dynamic = "force-dynamic";

/** The Money month to show, and its Excel history rows when it is a history month. */
async function selectMoneyMonth(requestedMonth: string | undefined, today: string, tab: string | undefined) {
  const [[{ firstExpenseOn }], [{ firstPlanMonth }], [{ firstHistoryMonth, lastHistoryMonth }]] = await Promise.all([
    db.select({ firstExpenseOn: min(moneyExpenses.spentOn) }).from(moneyExpenses),
    db.select({ firstPlanMonth: min(moneyPlan.month) }).from(moneyPlan),
    db.select({ firstHistoryMonth: min(moneyHistory.month), lastHistoryMonth: max(moneyHistory.month) }).from(moneyHistory),
  ]);
  const months = chooseMonth(requestedMonth, today, [firstPlanMonth, firstExpenseOn?.slice(0, 7), firstHistoryMonth].filter(Boolean).sort()[0] ?? undefined);
  const isHistoryMonth = isMonthBetween(months.month, firstHistoryMonth, lastHistoryMonth);
  const history = isHistoryMonth
    ? await db.select({ categoryId: moneyHistory.categoryId, amountCents: moneyHistory.amountCents }).from(moneyHistory).where(eq(moneyHistory.month, months.month))
    : undefined;
  if (tab === "money" && !isHistoryMonth) await copyPlanForwardIfNeeded(months.month);
  return { months, history };
}

function paidInSuggestions({ months, closedMonths, planRows, ...contribution }: Omit<Parameters<typeof monthContributionCents>[0], "month" | "closedShares" | "planCents"> & {
  months: string[]; closedMonths: (typeof moneyClosedMonths.$inferSelect)[]; planRows: (typeof moneyPlan.$inferSelect)[];
}) {
  return months.map((month) => {
    const closedMonth = closedMonths.find((row) => row.month === month);
    return { month, cents: monthContributionCents({
      ...contribution, month,
      closedShares: closedMonth && { Patryk: closedMonth.patrykShare, Marlena: closedMonth.marlenaShare },
      planCents: planTotalCents(month, planRows),
    }) };
  });
}

export default async function HomePage({ searchParams }: { searchParams: Promise<{ month?: string; tab?: string }> }) {
  await ensureDatabaseReady();
  const { month, tab } = await searchParams;
  // Today always shows the current month, even from a bookmarked `?tab=today&month=…`.
  const requestedMonth = tab === "money" || tab === "runway" ? month : undefined;
  const today = madridDate(serverNow());
  await copyPlanForwardIfNeeded(today.slice(0, 7));
  const { bills, billReminders } = await addDueBillsAndListReminders(today);
  const { months, history } = await selectMoneyMonth(requestedMonth, today, tab);
  const planRows = await db.select().from(moneyPlan).orderBy(asc(moneyPlan.month));

  const [allPapers, allPaperItems, petTravel] = await Promise.all([db.select().from(papers), db.select().from(paperItems).orderBy(asc(paperItems.id)), db.query.petTravel.findFirst()]);
  const [allIdeas, allRestaurants, allFilms, allTodos, allTodoItems, allEvents, allPetSteps, personalExpenses, closedMonths, openingBalance, paybacks, allPets, categories, recentExpenses, monthExpenses, incomeSetups, incomeEntries, [split], warsawRent, settleChanges, balanceChecks, jointExpenses, jointDebts, jointChanges] = await Promise.all([
    db.select().from(ideas),
    db.select().from(restaurants),
    db.select().from(films),
    db.select().from(todos),
    db.select().from(todoItems).orderBy(asc(todoItems.id)),
    db.select().from(events),
    db.select().from(petTransitSteps).orderBy(asc(petTransitSteps.sortOrder)),
    db.select().from(moneyExpenses).where(and(ne(moneyExpenses.paidBy, "joint"), eq(moneyExpenses.isDeleted, false))),
    db.select().from(moneyClosedMonths),
    db.select().from(moneyOpeningBalance).orderBy(asc(moneyOpeningBalance.owedOn)),
    db.select().from(moneyPaybacks).orderBy(asc(moneyPaybacks.paidOn), asc(moneyPaybacks.id)),
    db.select().from(pets).orderBy(asc(pets.id)),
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
    db.select().from(moneyJointDebts).orderBy(asc(moneyJointDebts.paidOn), asc(moneyJointDebts.id)),
    db.select().from(moneyJointDebtChanges).orderBy(asc(moneyJointDebtChanges.id)),
  ]);
  const firstSettleMonth = [...openingBalance.map((row) => row.owedOn), ...paybacks.map((row) => row.paidOn), ...jointDebts.map((row) => row.paidOn), ...personalExpenses.map((row) => row.spentOn)]
    .map((date) => date.slice(0, 7)).sort()[0];
  const incomeMonths = chooseMonth(requestedMonth, today, firstIncomeMonth(today));
  const balanceRows = balanceCheckRows(balanceChecks, jointExpenses, jointDebts);
  const latestCheckOn = balanceRows.at(-1)?.checkedOn;
  const [closed, latestRate, prefillRate, payments, paidInPayments, partner] = await Promise.all([
    db.query.moneyClosedMonths.findFirst({ where: eq(moneyClosedMonths.month, incomeMonths.month) }),
    nbpRate(today),
    nbpRate(incomeRateDate(incomeMonths.month, today)),
    db.select().from(moneyContributionPayments).where(eq(moneyContributionPayments.forMonth, incomeMonths.month))
      .orderBy(asc(moneyContributionPayments.paidOn), asc(moneyContributionPayments.id)),
    latestCheckOn
      ? db.select({ paidOn: moneyContributionPayments.paidOn, amountCents: moneyContributionPayments.amountCents, isDeleted: moneyContributionPayments.isDeleted })
        .from(moneyContributionPayments).where(and(gt(moneyContributionPayments.paidOn, latestCheckOn), eq(moneyContributionPayments.isDeleted, false)))
      : [],
    findSignedInPartner(),
  ]);
  const [changes, paymentChanges] = await Promise.all([
    monthExpenses.length
      ? db.select().from(moneyExpenseChanges).where(inArray(moneyExpenseChanges.expenseId, monthExpenses.map((expense) => expense.id))).orderBy(asc(moneyExpenseChanges.id))
      : [],
    payments.length
      ? db.select().from(moneyContributionPaymentChanges).where(inArray(moneyContributionPaymentChanges.rowId, payments.map((payment) => payment.id))).orderBy(asc(moneyContributionPaymentChanges.id))
      : [],
  ]);
  const splitBasis = split?.basis ?? DEFAULT_SPLIT_BASIS;
  const groupOrder = new Map(categories.filter((category) => !category.parentId).map((group) => [group.id, group.sortOrder]));
  const visibleSubcategoryIds = categories
    .filter((category) => category.parentId && !category.isHidden)
    .sort((a, b) => groupOrder.get(a.parentId!)! - groupOrder.get(b.parentId!)! || a.sortOrder - b.sortOrder)
    .map((category) => category.id);

  return (
    <CommandCenterApp
      todos={{ today, todos: allTodos, items: allTodoItems }}
      papers={{ today, papers: allPapers, items: allPaperItems }}
      events={allEvents}
      ideas={allIdeas}
      restaurants={allRestaurants}
      films={allFilms}
      calendarToken={process.env.CALENDAR_TOKEN}
      petSteps={allPetSteps}
      pets={allPets}
      petTravel={petTravel ?? { flightOn: CAT_FLIGHT_DATE, updatedAt: "" }}
      money={{
        today, ...months, plan: inheritedPlan(months.month, planRows), categories, expenses: monthExpenses, changes,
        quickCategoryIds: quickCategoryIds(recentExpenses, visibleSubcategoryIds, today),
        history, bills, billReminders, plannedThingsCents: openThingsTotalCents(await db.select().from(shoppingThings)),
        canScanReceipts: Boolean(process.env.GEMINI_API_KEY),
      }}
      income={{
        ...incomeMonths, setups: incomeSetups, entries: incomeEntries, latestRate, prefillRate,
        splitBasis, warsawRent,
        // The middleware lets local development without SESSION_SECRET in signed out.
        payments: { partner: partner ?? "Patryk", rows: payments, changes: paymentChanges },
        closed: closed && {
          basis: closed.basis, monthCount: closed.monthCount, closedBy: closed.closedBy, closedAt: closed.closedAt,
          averageNetCents: { Patryk: closed.patrykAverageNetCents, Marlena: closed.marlenaAverageNetCents },
          shares: { Patryk: closed.patrykShare, Marlena: closed.marlenaShare },
        },
        planCents: planTotalCents(incomeMonths.month, planRows),
        balance: {
          today, checks: balanceRows, paidInPayments,
          paidInSuggestions: latestRate && paidInSuggestions({
            months: monthsAfter(balanceRows.at(-1)?.checkedOn.slice(0, 7), today.slice(0, 7)), closedMonths, planRows,
            basis: splitBasis, setups: incomeSetups, entries: incomeEntries, warsawRent, rate: latestRate.rate,
          }),
        },
      }}
      settle={{
        ...chooseMonth(requestedMonth, today, firstSettleMonth), expenses: personalExpenses, openingBalance, paybacks, changes: settleChanges, jointDebts, jointChanges,
        closed: closedMonths.map((row) => ({ month: row.month, shares: { Patryk: row.patrykShare, Marlena: row.marlenaShare } })),
      }}
    />
  );
}

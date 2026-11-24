import { asc, isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { moneyBills, moneyExpenseChanges, moneyExpenses } from "@/db/schema";
import { pendingDueDates } from "@/lib/money/bills";
import { serverNow } from "@/lib/server_clock";

type Bill = typeof moneyBills.$inferSelect;

/**
 * Adds an expense for every fixed-bill due date up to today not added yet (the unique bill + due date key keeps concurrent loads from doubling it),
 * then returns every bill and the variable-bill due dates still waiting for their amount.
 */
export async function addDueBillsAndListReminders(today: string) {
  const [bills, recorded] = await Promise.all([
    db.select().from(moneyBills).orderBy(asc(moneyBills.name)),
    db.select({ billId: moneyExpenses.billId, billDueOn: moneyExpenses.billDueOn }).from(moneyExpenses).where(isNotNull(moneyExpenses.billId)),
  ]);
  const pending = bills.map((bill) => ({
    bill,
    dueDates: pendingDueDates(bill, recorded.filter((row) => row.billId === bill.id).map((row) => row.billDueOn!), today),
  }));
  await addFixedBillExpensesIfNeeded(pending.filter(({ bill }) => bill.amountCents !== null).flatMap(({ bill, dueDates }) => dueDates.map((dueOn) => ({ bill, dueOn }))));
  const billReminders = pending.filter(({ bill }) => bill.amountCents === null)
    .flatMap(({ bill, dueDates }) => dueDates.map((dueOn) => ({ billId: bill.id, dueOn, name: bill.name, categoryId: bill.categoryId, paidBy: bill.paidBy })));
  return { bills, billReminders };
}

async function addFixedBillExpensesIfNeeded(due: { bill: Bill; dueOn: string }[]) {
  if (!due.length) return;
  const now = serverNow();
  await db.transaction(async (tx) => {
    const added = await tx.insert(moneyExpenses)
      .values(due.map(({ bill, dueOn }) => ({
        amountCents: bill.amountCents!, categoryId: bill.categoryId, spentOn: dueOn, note: bill.name, paidBy: bill.paidBy,
        billId: bill.id, billDueOn: dueOn, enteredBy: bill.createdBy, createdAt: now, updatedAt: now,
      })))
      .onConflictDoNothing({ target: [moneyExpenses.billId, moneyExpenses.billDueOn] }).returning();
    if (!added.length) return;
    await tx.insert(moneyExpenseChanges).values(added.map((row) => ({
      expenseId: row.id, changedBy: row.enteredBy, changedAt: now, action: "add" as const,
      newValues: JSON.stringify({ amountCents: row.amountCents, categoryId: row.categoryId, spentOn: row.spentOn, note: row.note, paidBy: row.paidBy, isAutomatic: true }),
    })));
  });
}

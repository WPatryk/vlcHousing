import { isNotNull } from "drizzle-orm";
import { db } from "@/db";
import { moneyBills, moneyExpenseChanges, moneyExpenses } from "@/db/schema";
import { pendingDueDates } from "@/lib/money/bills";
import { serverNow } from "@/lib/server_clock";

type Bill = typeof moneyBills.$inferSelect;

/** Each bill with its due dates up to today that have no expense yet (deleted expenses count as recorded). */
async function billsWithPendingDates(today: string) {
  const [bills, recorded] = await Promise.all([
    db.select().from(moneyBills),
    db.select({ billId: moneyExpenses.billId, billDueOn: moneyExpenses.billDueOn }).from(moneyExpenses).where(isNotNull(moneyExpenses.billId)),
  ]);
  return bills.map((bill) => ({
    bill,
    dueDates: pendingDueDates(bill, recorded.filter((row) => row.billId === bill.id).map((row) => row.billDueOn!), today),
  }));
}

/** Adds an expense for every fixed-bill due date up to today not added yet; the unique (bill, due date) key keeps concurrent loads from doubling it. */
export async function addDueFixedBillsIfNeeded(today: string) {
  const due = (await billsWithPendingDates(today)).filter(({ bill }) => bill.amountCents !== null)
    .flatMap(({ bill, dueDates }) => dueDates.map((dueOn) => ({ bill, dueOn })));
  if (!due.length) return;
  const now = serverNow();
  const expense = (bill: Bill, dueOn: string) => ({ amountCents: bill.amountCents!, categoryId: bill.categoryId, spentOn: dueOn, note: bill.name, paidBy: bill.paidBy });
  await db.transaction(async (tx) => {
    const added = await tx.insert(moneyExpenses)
      .values(due.map(({ bill, dueOn }) => ({ ...expense(bill, dueOn), billId: bill.id, billDueOn: dueOn, enteredBy: bill.createdBy, createdAt: now, updatedAt: now })))
      .onConflictDoNothing({ target: [moneyExpenses.billId, moneyExpenses.billDueOn] }).returning();
    if (!added.length) return;
    await tx.insert(moneyExpenseChanges).values(added.map((row) => ({
      expenseId: row.id, changedBy: row.enteredBy, changedAt: now, action: "add" as const,
      newValues: JSON.stringify({ amountCents: row.amountCents, categoryId: row.categoryId, spentOn: row.spentOn, note: row.note, paidBy: row.paidBy, isAutomatic: true }),
    })));
  });
}

/** Variable-bill due dates up to today that still wait for their amount. */
export async function variableBillReminders(today: string) {
  return (await billsWithPendingDates(today)).filter(({ bill }) => bill.amountCents === null)
    .flatMap(({ bill, dueDates }) => dueDates.map((dueOn) => ({ billId: bill.id, dueOn, name: bill.name, categoryId: bill.categoryId, paidBy: bill.paidBy })));
}

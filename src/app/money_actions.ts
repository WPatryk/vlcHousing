"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { and, eq, gt, inArray, isNotNull, isNull, like, or, sql } from "drizzle-orm";
import { db } from "@/db";
import { copyPlanForwardIfNeeded } from "@/db/money_plan";
import { moneyBalanceChecks, moneyBills, moneyCategories, moneyExpenseChanges, moneyExpenses, moneyHistory, moneyIncomeEntries, moneyIncomeSetups, moneyClosedMonths, moneyContributionPaymentChanges, moneyContributionPayments, moneyIncomeSplit, moneyJointDebtChanges, moneyJointDebts, moneyOpeningBalance, moneyPaybacks, moneyPlan, moneySettleChanges, moneyWarsawRent } from "@/db/schema";
import { createSafeAction } from "@/lib/actions/safe_action";
import { signedInPartner } from "@/lib/signed_in_partner";
import { serverNow } from "@/lib/server_clock";
import { CATEGORY_NAME_MAX_LENGTH, CATEGORY_NAME_TAKEN, changedFields, EXPENSE_ALREADY_SAVED, EXPENSE_CHANGED, EXPENSE_FIELDS, IMPORTED_MONTH, madridDate, MAX_EXPENSE_CENTS, NOTE_MAX_LENGTH, PAYERS } from "@/lib/money/expense_rules";
import { currentSplit, DEFAULT_SPLIT_BASIS, NO_SPLIT, SPLIT_BASES } from "@/lib/money/contributions";
import {
  INCOME_CURRENCIES, INCOME_SETUP_MISSING, MAX_EXCHANGE_RATE, MAX_PERCENT, MIN_EXCHANGE_RATE, PERSONS, RATE_ONLY_FOR_EUR, RATE_STEP, setupForMonth,
  socialZusFromTotal, TAX_FORM_CHANGE_NOT_JANUARY, TAX_FORMS,
} from "@/lib/money/income";
import { JOINT_DEBT_FIELDS, JOINT_DEBT_KINDS } from "@/lib/money/joint_debts";
import { firstIncomeMonth, lastDayOfNextMonth, lastIncomeMonth, MONTH_PATTERN } from "@/lib/money/month_budget";
import { CONTRIBUTION_PAYMENT_FIELDS, eurCentsFromPln, PAYMENT_KINDS } from "@/lib/money/contribution_payments";
import { RECEIPT_NOTHING_TO_SAVE, receiptRows } from "@/lib/money/receipt";
import { BILL_FREQUENCIES, BILL_NAME_MAX_LENGTH, billDueDates, MAX_BILL_DAY, MONTHS_PER_YEAR } from "@/lib/money/bills";

const expenseSchema = z.object({
  amountCents: z.number().int().positive().max(MAX_EXPENSE_CENTS),
  categoryId: z.number().int(),
  spentOn: z.iso.date().refine((date) => date <= lastDayOfNextMonth(madridDate(serverNow()))),
  note: z.string().trim().max(NOTE_MAX_LENGTH).transform((note) => note || null),
  paidBy: z.enum(PAYERS),
});

/** A subcategory (not a group) that is visible, or the one this expense already has. */
function assertUsableCategory(category: typeof moneyCategories.$inferSelect | undefined, currentCategoryId?: number) {
  if (!category?.parentId || (category.isHidden && category.id !== currentCategoryId)) throw new Error("Unknown category.");
}

/** The amount typed for a variable bill must belong to one of its real due dates up to today. */
async function getVariableBill(billId: number, billDueOn: string) {
  const bill = await db.query.moneyBills.findFirst({ where: eq(moneyBills.id, billId) });
  if (!bill || bill.amountCents !== null || !billDueDates(bill, madridDate(serverNow())).includes(billDueOn)) throw new Error("Unknown bill.");
  return bill;
}

/** Months imported from Excel stay as Excel has them, so no Casita spending may land in them. */
async function assertOutsideHistory(date: string) {
  const [{ first, last }] = await db.select({ first: sql<string | null>`min(${moneyHistory.month})`, last: sql<string | null>`max(${moneyHistory.month})` }).from(moneyHistory);
  const month = date.slice(0, 7);
  if (first && last && month >= first && month <= last) throw new Error(IMPORTED_MONTH);
}

const addedExpenseSchema = expenseSchema.extend({ clientRequestId: z.uuid().optional(), billId: z.number().int().optional(), billDueOn: z.iso.date().optional() })
  .refine((expense) => (expense.billId === undefined) === (expense.billDueOn === undefined));

export async function addExpenseAction(input: unknown) {
  return createSafeAction(addedExpenseSchema, async ({ clientRequestId, billId, billDueOn, ...values }) => {
    const partner = await signedInPartner();
    const bill = billId === undefined ? undefined : await getVariableBill(billId, billDueOn!);
    assertUsableCategory(await db.query.moneyCategories.findFirst({ where: eq(moneyCategories.id, values.categoryId) }), bill?.categoryId);
    await assertOutsideHistory(values.spentOn);
    const now = serverNow();
    const id = await db.transaction(async (tx) => {
      const [added] = await tx.insert(moneyExpenses).values({ ...values, billId, billDueOn, clientRequestId, enteredBy: partner, createdAt: now, updatedAt: now })
        .onConflictDoNothing({ target: moneyExpenses.clientRequestId }).returning({ id: moneyExpenses.id });
      if (!added) {
        const saved = await tx.query.moneyExpenses.findFirst({ where: eq(moneyExpenses.clientRequestId, clientRequestId!) });
        const retried = { ...values, billId: billId ?? null, billDueOn: billDueOn ?? null };
        if ((["billId", "billDueOn", ...EXPENSE_FIELDS] as const).some((field) => saved?.[field] !== retried[field])) throw new Error(EXPENSE_ALREADY_SAVED);
        return saved!.id;
      }
      await tx.insert(moneyExpenseChanges).values({ expenseId: added.id, changedBy: partner, changedAt: now, action: "add", newValues: JSON.stringify(values) });
      return added.id;
    });
    revalidatePath("/");
    return id;
  })(input);
}

const receiptSchema = z.object({
  clientRequestId: z.uuid(),
  spentOn: z.iso.date().refine((date) => date <= madridDate(serverNow())),
  shop: z.string().max(NOTE_MAX_LENGTH),
  paidBy: z.enum(PAYERS),
  lines: z.array(z.object({
    label: z.string().trim().max(NOTE_MAX_LENGTH),
    amountCents: z.number().int().positive().max(MAX_EXPENSE_CENTS),
    categoryId: z.number().int(),
    personal: z.enum(PERSONS).optional(),
  })).min(1),
});

/** Whether the rows already saved under a receipt's request id are exactly the rows this retry would save. */
function matchesSaved<Values, Field extends keyof Values>(
  rows: { clientRequestId: string; values: Values }[], saved: ({ clientRequestId: string | null } & { [Key in Field]: unknown })[], fields: readonly Field[],
) {
  return saved.length === rows.length && rows.every((row) => saved.some((savedRow) =>
    savedRow.clientRequestId === row.clientRequestId && fields.every((field) => savedRow[field] === row.values[field])));
}

/**
 * Saves a reviewed receipt (`receiptRows`) in one transaction. Each row's request id is the receipt's id plus its key, so a
 * retry finds the rows it saved: the same set is success with nothing added, a different set is refused.
 */
export async function saveReceiptAction(input: unknown) {
  return createSafeAction(receiptSchema, async ({ clientRequestId, spentOn, paidBy, ...receipt }) => {
    const partner = await signedInPartner();
    const rows = receiptRows({ ...receipt, paidBy });
    if (!rows.expenses.length && !rows.debts.length) throw new Error(RECEIPT_NOTHING_TO_SAVE);
    if ([...rows.expenses, ...rows.debts].some((row) => row.amountCents > MAX_EXPENSE_CENTS)) throw new Error("Amount too large.");
    for (const { categoryId } of rows.expenses) assertUsableCategory(await findCategory(categoryId));
    await assertOutsideHistory(spentOn);
    const expenses = rows.expenses.map(({ categoryId, amountCents, note }) => ({
      clientRequestId: `${clientRequestId}:expense:${categoryId}`, values: { amountCents, categoryId, spentOn, note, paidBy },
    }));
    const debts = rows.debts.map(({ person, amountCents, note }) => ({
      clientRequestId: `${clientRequestId}:debt:${person}`, values: { kind: "purchase" as const, paidOn: spentOn, person, amountCents, note },
    }));
    const now = serverNow();
    await db.transaction(async (tx) => {
      const savedExpenses = await tx.select().from(moneyExpenses).where(like(moneyExpenses.clientRequestId, `${clientRequestId}:%`));
      const savedDebts = await tx.select().from(moneyJointDebts).where(like(moneyJointDebts.clientRequestId, `${clientRequestId}:%`));
      if (savedExpenses.length || savedDebts.length) {
        const isSameReceipt = matchesSaved(expenses, savedExpenses, EXPENSE_FIELDS) && matchesSaved(debts, savedDebts, ADDED_JOINT_DEBT_FIELDS);
        if (!isSameReceipt) throw new Error(EXPENSE_ALREADY_SAVED);
        return;
      }
      for (const { clientRequestId: rowRequestId, values } of expenses) {
        const [added] = await tx.insert(moneyExpenses).values({ ...values, clientRequestId: rowRequestId, enteredBy: partner, createdAt: now, updatedAt: now }).returning({ id: moneyExpenses.id });
        await tx.insert(moneyExpenseChanges).values({ expenseId: added.id, changedBy: partner, changedAt: now, action: "add", newValues: JSON.stringify(values) });
      }
      for (const { clientRequestId: rowRequestId, values } of debts) {
        const [added] = await tx.insert(moneyJointDebts).values({ ...values, clientRequestId: rowRequestId, enteredBy: partner, createdAt: now, updatedAt: now }).returning({ id: moneyJointDebts.id });
        await tx.insert(moneyJointDebtChanges).values({ rowId: added.id, changedBy: partner, changedAt: now, action: "add", newValues: JSON.stringify(values) });
      }
    });
    revalidatePath("/");
  })(input);
}

export async function editExpenseAction(input: unknown) {
  return createSafeAction(expenseSchema.extend({ id: z.number().int(), updatedAt: z.string() }), async ({ id, updatedAt, ...values }) => {
    const partner = await signedInPartner();
    await assertOutsideHistory(values.spentOn);
    const now = serverNow();
    await db.transaction(async (tx) => {
      const expense = await tx.query.moneyExpenses.findFirst({ where: eq(moneyExpenses.id, id) });
      if (expense?.isDeleted !== false || expense.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
      assertUsableCategory(await tx.query.moneyCategories.findFirst({ where: eq(moneyCategories.id, values.categoryId) }), expense.categoryId);
      const change = changedFields(expense, values, EXPENSE_FIELDS);
      if (!change) return;
      await tx.update(moneyExpenses).set({ ...values, updatedAt: now }).where(eq(moneyExpenses.id, id));
      await tx.insert(moneyExpenseChanges).values({ expenseId: id, ...editChange(partner, now, change) });
    });
    revalidatePath("/");
  })(input);
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];
type Partner = Awaited<ReturnType<typeof signedInPartner>>;

const editChange = (changedBy: Partner, changedAt: string, change: { oldValues: object; newValues: object }) =>
  ({ changedBy, changedAt, action: "edit" as const, oldValues: JSON.stringify(change.oldValues), newValues: JSON.stringify(change.newValues) });

/**
 * Soft delete (or restore) one row and log the change; the tables differ in their change-row columns, so each caller
 * passes the update (returning the rows it touched) and the change-row insert.
 */
function softDeleteAction(isDeleted: boolean, steps: {
  flip: (tx: Transaction, id: number, set: { isDeleted: boolean; deletedAt: string | null; updatedAt: string }) => Promise<unknown[]>;
  log: (tx: Transaction, id: number, change: { changedBy: Partner; changedAt: string; action: "delete" | "restore"; oldValues: string; newValues: string }) => Promise<unknown>;
}) {
  return createSafeAction(z.object({ id: z.number().int() }), async ({ id }) => {
    const partner = await signedInPartner();
    const now = serverNow();
    await db.transaction(async (tx) => {
      const updated = await steps.flip(tx, id, { isDeleted, deletedAt: isDeleted ? now : null, updatedAt: now });
      if (!updated.length) throw new Error(EXPENSE_CHANGED);
      await steps.log(tx, id, {
        changedBy: partner, changedAt: now, action: isDeleted ? "delete" : "restore",
        oldValues: JSON.stringify({ isDeleted: !isDeleted }), newValues: JSON.stringify({ isDeleted }),
      });
    });
    revalidatePath("/");
  });
}

function setDeleted(isDeleted: boolean) {
  return softDeleteAction(isDeleted, {
    flip: (tx, id, set) => tx.update(moneyExpenses).set(set)
      .where(and(eq(moneyExpenses.id, id), eq(moneyExpenses.isDeleted, !isDeleted))).returning({ id: moneyExpenses.id }),
    log: (tx, id, change) => tx.insert(moneyExpenseChanges).values({ expenseId: id, ...change }),
  });
}

export async function deleteExpenseAction(input: unknown) {
  return setDeleted(true)(input);
}

export async function restoreExpenseAction(input: unknown) {
  return setDeleted(false)(input);
}

const paybackSchema = z.object({
  paidOn: z.iso.date().refine((date) => date <= madridDate(serverNow())),
  paidBy: z.enum(PERSONS),
  amountCents: z.number().int().positive().max(MAX_EXPENSE_CENTS),
  currency: z.enum(INCOME_CURRENCIES),
  note: z.string().trim().max(NOTE_MAX_LENGTH).transform((note) => note || null),
});

const PAYBACK_FIELDS = ["paidOn", "paidBy", "amountCents", "currency", "note"] as const;
const editedRow = z.object({ id: z.number().int(), updatedAt: z.string() });

export async function addPaybackAction(input: unknown) {
  return createSafeAction(paybackSchema.extend({ clientRequestId: z.uuid().optional() }), async (values) => {
    const enteredBy = await signedInPartner();
    const now = serverNow();
    await db.transaction(async (tx) => {
      const [added] = await tx.insert(moneyPaybacks).values({ ...values, enteredBy, createdAt: now, updatedAt: now })
        .onConflictDoNothing({ target: moneyPaybacks.clientRequestId }).returning({ id: moneyPaybacks.id });
      if (added) {
        const newValues = Object.fromEntries(PAYBACK_FIELDS.map((field) => [field, values[field]]));
        await tx.insert(moneySettleChanges).values({ kind: "payback", rowId: added.id, changedBy: enteredBy, changedAt: now, action: "add", newValues: JSON.stringify(newValues) });
        return;
      }
      const saved = await tx.query.moneyPaybacks.findFirst({ where: eq(moneyPaybacks.clientRequestId, values.clientRequestId!) });
      if (PAYBACK_FIELDS.some((field) => saved?.[field] !== values[field])) throw new Error("Payback retried with other details.");
    });
    revalidatePath("/");
  })(input);
}

export async function editPaybackAction(input: unknown) {
  return createSafeAction(paybackSchema.extend(editedRow.shape), async ({ id, updatedAt, ...values }) => {
    const partner = await signedInPartner();
    const now = serverNow();
    await db.transaction(async (tx) => {
      const payback = await tx.query.moneyPaybacks.findFirst({ where: eq(moneyPaybacks.id, id) });
      if (payback?.isDeleted !== false || payback.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
      const change = changedFields(payback, values, PAYBACK_FIELDS);
      if (!change) return;
      if ("amountCents" in change.newValues) Object.assign(change, { oldValues: { ...change.oldValues, amountCurrency: payback.currency }, newValues: { ...change.newValues, amountCurrency: values.currency } });
      await tx.update(moneyPaybacks).set({ ...values, updatedAt: now }).where(eq(moneyPaybacks.id, id));
      await tx.insert(moneySettleChanges).values({ kind: "payback", rowId: id, ...editChange(partner, now, change) });
    });
    revalidatePath("/");
  })(input);
}

function setPaybackDeleted(isDeleted: boolean) {
  return softDeleteAction(isDeleted, {
    flip: (tx, id, set) => tx.update(moneyPaybacks).set(set)
      .where(and(eq(moneyPaybacks.id, id), eq(moneyPaybacks.isDeleted, !isDeleted))).returning({ id: moneyPaybacks.id }),
    log: (tx, id, change) => tx.insert(moneySettleChanges).values({ kind: "payback", rowId: id, ...change }),
  });
}

export async function deletePaybackAction(input: unknown) {
  return setPaybackDeleted(true)(input);
}

export async function restorePaybackAction(input: unknown) {
  return setPaybackDeleted(false)(input);
}

const jointDebtSchema = z.object({
  paidOn: z.iso.date().refine((date) => date <= madridDate(serverNow())),
  person: z.enum(PERSONS),
  amountCents: z.number().int().positive().max(MAX_EXPENSE_CENTS),
  note: z.string().trim().max(NOTE_MAX_LENGTH).transform((note) => note || null),
});
const ADDED_JOINT_DEBT_FIELDS = ["kind", ...JOINT_DEBT_FIELDS] as const;

export async function addJointDebtAction(input: unknown) {
  return createSafeAction(jointDebtSchema.extend({ kind: z.enum(JOINT_DEBT_KINDS), clientRequestId: z.uuid().optional() }), async (values) => {
    const enteredBy = await signedInPartner();
    const now = serverNow();
    await db.transaction(async (tx) => {
      const [added] = await tx.insert(moneyJointDebts).values({ ...values, enteredBy, createdAt: now, updatedAt: now })
        .onConflictDoNothing({ target: moneyJointDebts.clientRequestId }).returning({ id: moneyJointDebts.id });
      if (added) {
        const newValues = Object.fromEntries(ADDED_JOINT_DEBT_FIELDS.map((field) => [field, values[field]]));
        await tx.insert(moneyJointDebtChanges).values({ rowId: added.id, changedBy: enteredBy, changedAt: now, action: "add", newValues: JSON.stringify(newValues) });
        return;
      }
      const saved = await tx.query.moneyJointDebts.findFirst({ where: eq(moneyJointDebts.clientRequestId, values.clientRequestId!) });
      if (ADDED_JOINT_DEBT_FIELDS.some((field) => saved?.[field] !== values[field])) throw new Error("Joint-account entry retried with other details.");
    });
    revalidatePath("/");
  })(input);
}

export async function editJointDebtAction(input: unknown) {
  return createSafeAction(jointDebtSchema.extend(editedRow.shape), async ({ id, updatedAt, ...values }) => {
    const partner = await signedInPartner();
    const now = serverNow();
    await db.transaction(async (tx) => {
      const row = await tx.query.moneyJointDebts.findFirst({ where: eq(moneyJointDebts.id, id) });
      if (row?.isDeleted !== false || row.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
      const change = changedFields(row, values, JOINT_DEBT_FIELDS);
      if (!change) return;
      await tx.update(moneyJointDebts).set({ ...values, updatedAt: now }).where(eq(moneyJointDebts.id, id));
      await tx.insert(moneyJointDebtChanges).values({ rowId: id, ...editChange(partner, now, change) });
    });
    revalidatePath("/");
  })(input);
}

function setJointDebtDeleted(isDeleted: boolean) {
  return softDeleteAction(isDeleted, {
    flip: (tx, id, set) => tx.update(moneyJointDebts).set(set)
      .where(and(eq(moneyJointDebts.id, id), eq(moneyJointDebts.isDeleted, !isDeleted))).returning({ id: moneyJointDebts.id }),
    log: (tx, id, change) => tx.insert(moneyJointDebtChanges).values({ rowId: id, ...change }),
  });
}

export async function deleteJointDebtAction(input: unknown) {
  return setJointDebtDeleted(true)(input);
}

export async function restoreJointDebtAction(input: unknown) {
  return setJointDebtDeleted(false)(input);
}

const exchangeRate = z.number().min(MIN_EXCHANGE_RATE).max(MAX_EXCHANGE_RATE).multipleOf(RATE_STEP);

const contributionPaymentSchema = z.object({
  paidOn: z.iso.date().refine((date) => date <= madridDate(serverNow())),
  forMonth: z.string().regex(MONTH_PATTERN).refine((month) => {
    const today = madridDate(serverNow());
    return month >= firstIncomeMonth(today) && month <= lastIncomeMonth(today);
  }),
  kind: z.enum(PAYMENT_KINDS).default("contribution"),
  person: z.enum(PERSONS),
  amountCents: z.number().int().positive().max(MAX_EXPENSE_CENTS).optional(),
  amountPlnCents: z.number().int().positive().max(MAX_EXPENSE_CENTS).optional(),
  exchangeRate: exchangeRate.optional(),
  note: z.string().trim().max(NOTE_MAX_LENGTH).transform((note) => note || null),
});

/** The stored row: a contribution keeps its € and has no zł or rate; forwarded rent is Patryk's money with the € worked out here from zł and rate. */
function paymentRow<Values extends z.infer<typeof contributionPaymentSchema>>({ kind, person, amountCents, amountPlnCents, exchangeRate, ...rest }: Values) {
  if (kind === "contribution") {
    if (amountCents === undefined) throw new Error("A payment needs an amount in €.");
    return { ...rest, kind, person, amountCents, amountPlnCents: null, exchangeRate: null };
  }
  if (amountPlnCents === undefined || exchangeRate === undefined) throw new Error("Warsaw rent needs an amount in zł and a rate.");
  const rentCents = eurCentsFromPln(amountPlnCents, exchangeRate);
  if (rentCents < 1 || rentCents > MAX_EXPENSE_CENTS) throw new Error("Warsaw rent in € is out of range.");
  return { ...rest, kind, person: "Patryk" as const, amountCents: rentCents, amountPlnCents, exchangeRate };
}

export async function addContributionPaymentAction(input: unknown) {
  return createSafeAction(contributionPaymentSchema.extend({ clientRequestId: z.uuid().optional() }), async (input) => {
    const values = paymentRow(input);
    const enteredBy = await signedInPartner();
    const now = serverNow();
    await db.transaction(async (tx) => {
      const [added] = await tx.insert(moneyContributionPayments).values({ ...values, enteredBy, createdAt: now, updatedAt: now })
        .onConflictDoNothing({ target: moneyContributionPayments.clientRequestId }).returning({ id: moneyContributionPayments.id });
      if (added) {
        const newValues = Object.fromEntries(CONTRIBUTION_PAYMENT_FIELDS.map((field) => [field, values[field]]));
        await tx.insert(moneyContributionPaymentChanges).values({ rowId: added.id, changedBy: enteredBy, changedAt: now, action: "add", newValues: JSON.stringify(newValues) });
        return;
      }
      const saved = await tx.query.moneyContributionPayments.findFirst({ where: eq(moneyContributionPayments.clientRequestId, values.clientRequestId!) });
      if (CONTRIBUTION_PAYMENT_FIELDS.some((field) => saved?.[field] !== values[field])) throw new Error("Contribution payment retried with other details.");
    });
    revalidatePath("/");
  })(input);
}

export async function editContributionPaymentAction(input: unknown) {
  return createSafeAction(contributionPaymentSchema.extend(editedRow.shape), async ({ id, updatedAt, ...input }) => {
    const values = paymentRow(input);
    const partner = await signedInPartner();
    const now = serverNow();
    await db.transaction(async (tx) => {
      const row = await tx.query.moneyContributionPayments.findFirst({ where: eq(moneyContributionPayments.id, id) });
      if (row?.isDeleted !== false || row.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
      const change = changedFields(row, values, CONTRIBUTION_PAYMENT_FIELDS);
      if (!change) return;
      await tx.update(moneyContributionPayments).set({ ...values, updatedAt: now }).where(eq(moneyContributionPayments.id, id));
      await tx.insert(moneyContributionPaymentChanges).values({ rowId: id, ...editChange(partner, now, change) });
    });
    revalidatePath("/");
  })(input);
}

function setContributionPaymentDeleted(isDeleted: boolean) {
  return softDeleteAction(isDeleted, {
    flip: (tx, id, set) => tx.update(moneyContributionPayments).set(set)
      .where(and(eq(moneyContributionPayments.id, id), eq(moneyContributionPayments.isDeleted, !isDeleted))).returning({ id: moneyContributionPayments.id }),
    log: (tx, id, change) => tx.insert(moneyContributionPaymentChanges).values({ rowId: id, ...change }),
  });
}

export async function deleteContributionPaymentAction(input: unknown) {
  return setContributionPaymentDeleted(true)(input);
}

export async function restoreContributionPaymentAction(input: unknown) {
  return setContributionPaymentDeleted(false)(input);
}

const OPENING_FIELDS = ["owedOn", "owedBy", "amountCents", "currency"] as const;

export async function editOpeningBalanceAction(input: unknown) {
  const openingSchema = editedRow.extend({
    owedOn: z.iso.date().refine((date) => date <= lastDayOfNextMonth(madridDate(serverNow()))),
    owedBy: z.enum(PERSONS),
    amountCents: z.number().int().positive().max(MAX_EXPENSE_CENTS),
    currency: z.enum(INCOME_CURRENCIES),
  });
  return createSafeAction(openingSchema, async ({ id, updatedAt, ...values }) => {
    const partner = await signedInPartner();
    const now = serverNow();
    await db.transaction(async (tx) => {
      const opening = await tx.query.moneyOpeningBalance.findFirst({ where: eq(moneyOpeningBalance.id, id) });
      if (opening?.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
      const change = changedFields(opening, values, OPENING_FIELDS);
      if (!change) return;
      if ("amountCents" in change.newValues) Object.assign(change, { oldValues: { ...change.oldValues, amountCurrency: opening.currency }, newValues: { ...change.newValues, amountCurrency: values.currency } });
      await tx.update(moneyOpeningBalance).set({ ...values, updatedAt: now }).where(eq(moneyOpeningBalance.id, id));
      await tx.insert(moneySettleChanges).values({ kind: "opening", rowId: id, ...editChange(partner, now, change) });
    });
    revalidatePath("/");
  })(input);
}

const planSchema = z.object({
  month: z.string().regex(MONTH_PATTERN),
  amounts: z.array(z.object({ categoryId: z.number().int(), amountCents: z.number().int().min(0).max(MAX_EXPENSE_CENTS) })).min(1),
});

export async function savePlanAction(input: unknown) {
  return createSafeAction(planSchema, async ({ month, amounts }) => {
    await signedInPartner();
    const ids = [...new Set(amounts.map((amount) => amount.categoryId))];
    const subcategories = await db.select({ id: moneyCategories.id }).from(moneyCategories)
      .where(and(inArray(moneyCategories.id, ids), isNotNull(moneyCategories.parentId)));
    if (subcategories.length !== ids.length) throw new Error("Unknown category.");
    await copyPlanForwardIfNeeded(month);
    await db.insert(moneyPlan).values(amounts.map((amount) => ({ month, ...amount })))
      .onConflictDoUpdate({ target: [moneyPlan.month, moneyPlan.categoryId], set: { amountCents: sql`excluded.amount_cents` } });
    revalidatePath("/");
  })(input);
}

const categoryName = z.string().trim().min(1).max(CATEGORY_NAME_MAX_LENGTH);
const findCategory = (id: number) => db.query.moneyCategories.findFirst({ where: eq(moneyCategories.id, id) });

async function siblingsUnlessNameTaken(parentId: number | null, name: string, renamedId?: number) {
  const siblings = await db.select().from(moneyCategories)
    .where(parentId === null ? isNull(moneyCategories.parentId) : eq(moneyCategories.parentId, parentId));
  const key = name.toLocaleLowerCase("pl");
  if (siblings.some((sibling) => sibling.id !== renamedId && sibling.name.toLocaleLowerCase("pl") === key)) throw new Error(CATEGORY_NAME_TAKEN);
  return siblings;
}

export async function addCategoryAction(input: unknown) {
  return createSafeAction(z.object({ parentId: z.number().int(), name: categoryName }), async ({ parentId, name }) => {
    await signedInPartner();
    const group = await findCategory(parentId);
    if (!group || group.parentId) throw new Error("Unknown category.");
    const siblings = await siblingsUnlessNameTaken(parentId, name);
    await db.insert(moneyCategories).values({ parentId, name, sortOrder: Math.max(-1, ...siblings.map((sibling) => sibling.sortOrder)) + 1 });
    revalidatePath("/");
  })(input);
}

export async function renameCategoryAction(input: unknown) {
  return createSafeAction(z.object({ id: z.number().int(), name: categoryName }), async ({ id, name }) => {
    await signedInPartner();
    const category = await findCategory(id);
    if (!category) throw new Error("Unknown category.");
    await siblingsUnlessNameTaken(category.parentId, name, id);
    await db.update(moneyCategories).set({ name }).where(eq(moneyCategories.id, id));
    revalidatePath("/");
  })(input);
}

export async function setCategoryHiddenAction(input: unknown) {
  return createSafeAction(z.object({ id: z.number().int(), isHidden: z.boolean() }), async ({ id, isHidden }) => {
    await signedInPartner();
    const updated = await db.update(moneyCategories).set({ isHidden })
      .where(and(eq(moneyCategories.id, id), isNotNull(moneyCategories.parentId))).returning({ id: moneyCategories.id });
    if (!updated.length) throw new Error("Unknown category.");
    revalidatePath("/");
  })(input);
}

const billSchema = z.object({
  name: z.string().trim().min(1).max(BILL_NAME_MAX_LENGTH),
  categoryId: z.number().int(),
  paidBy: z.enum(PAYERS),
  frequency: z.enum(BILL_FREQUENCIES),
  dayOfMonth: z.number().int().min(1).max(MAX_BILL_DAY),
  month: z.number().int().min(1).max(MONTHS_PER_YEAR).nullable(),
  amountCents: z.number().int().positive().max(MAX_EXPENSE_CENTS).nullable(),
  startsOn: z.iso.date(),
  endsOn: z.iso.date().nullable(),
}).refine((bill) => (bill.frequency === "yearly") === (bill.month !== null) && (!bill.endsOn || bill.endsOn >= bill.startsOn));

export async function addBillAction(input: unknown) {
  return createSafeAction(billSchema, async (values) => {
    const createdBy = await signedInPartner();
    assertUsableCategory(await findCategory(values.categoryId));
    await assertOutsideHistory(values.startsOn);
    const now = serverNow();
    await db.insert(moneyBills).values({ ...values, createdBy, createdAt: now, updatedAt: now });
    revalidatePath("/");
  })(input);
}

export async function editBillAction(input: unknown) {
  return createSafeAction(billSchema.and(editedRow), async ({ id, updatedAt, ...values }) => {
    await signedInPartner();
    const bill = await db.query.moneyBills.findFirst({ where: eq(moneyBills.id, id) });
    if (bill?.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
    assertUsableCategory(await findCategory(values.categoryId), bill.categoryId);
    await assertOutsideHistory(values.startsOn);
    const now = serverNow();
    const today = madridDate(now);
    // A variable bill turned fixed starts now, so its new amount is never added for past unpaid dates.
    const startsOn = bill.amountCents === null && values.amountCents !== null && values.startsOn < today ? today : values.startsOn;
    await db.update(moneyBills).set({ ...values, startsOn, updatedAt: now }).where(eq(moneyBills.id, id));
    revalidatePath("/");
  })(input);
}

export async function endBillAction(input: unknown) {
  return createSafeAction(z.object({ id: z.number().int() }), async ({ id }) => {
    await signedInPartner();
    const now = serverNow();
    const today = madridDate(now);
    const updated = await db.update(moneyBills).set({ endsOn: sql`max(${today}, ${moneyBills.startsOn})`, updatedAt: now })
      .where(and(eq(moneyBills.id, id), or(isNull(moneyBills.endsOn), gt(moneyBills.endsOn, today)))).returning({ id: moneyBills.id });
    if (!updated.length) throw new Error(EXPENSE_CHANGED);
    revalidatePath("/");
  })(input);
}

const incomeCents = z.number().int().min(0).max(MAX_EXPENSE_CENTS);

const incomeSchema = z.object({
  month: z.string().regex(MONTH_PATTERN),
  person: z.enum(PERSONS),
  grossCents: incomeCents,
  currency: z.enum(INCOME_CURRENCIES),
  exchangeRate: exchangeRate.optional(),
  costsCents: incomeCents.default(0),
  zusTotalCents: incomeCents.default(0),
  taxPaidCents: incomeCents.nullable().default(null),
});

export async function saveIncomeAction(input: unknown) {
  return createSafeAction(incomeSchema, async ({ month, person, grossCents, currency, exchangeRate, costsCents, zusTotalCents, taxPaidCents }) => {
    await signedInPartner();
    if ((currency === "EUR") !== (exchangeRate !== undefined)) throw new Error(RATE_ONLY_FOR_EUR);
    const setup = setupForMonth(await db.select().from(moneyIncomeSetups), person, month);
    if (!setup) throw new Error(INCOME_SETUP_MISSING);
    const isSkala = setup.taxForm === "skala";
    const [stored] = await db.select({ socialZusCents: moneyIncomeEntries.socialZusCents }).from(moneyIncomeEntries)
      .where(and(eq(moneyIncomeEntries.month, month), eq(moneyIncomeEntries.person, person)));
    const postedEntry = { month, person, grossCents, currency, exchangeRate: exchangeRate ?? null, costsCents, socialZusCents: stored?.socialZusCents ?? 0 };
    const values = {
      grossCents, currency, exchangeRate: exchangeRate ?? null,
      costsCents, socialZusCents: isSkala ? socialZusFromTotal(setup, postedEntry, zusTotalCents) : 0, taxPaidCents: isSkala ? null : taxPaidCents,
    };
    await db.insert(moneyIncomeEntries).values({ month, person, ...values })
      .onConflictDoUpdate({ target: [moneyIncomeEntries.month, moneyIncomeEntries.person], set: values });
    revalidatePath("/");
  })(input);
}

const incomeSetupSchema = z.object({
  person: z.enum(PERSONS),
  validFrom: z.string().regex(MONTH_PATTERN),
  taxForm: z.enum(TAX_FORMS),
  currency: z.enum(INCOME_CURRENCIES),
  ryczaltRatePercent: z.number().positive().max(MAX_PERCENT).nullable(),
  socialZusCents: incomeCents,
  healthCents: incomeCents,
}).refine((setup) => setup.taxForm === "skala" || setup.ryczaltRatePercent !== null);

const isJanuary = (month: string) => month.endsWith("-01");

/** Polish tax form changes only from January: after this row is saved, no row may change the form in another month. */
async function assertTaxFormChangesOnlyInJanuary(person: (typeof PERSONS)[number], validFrom: string, taxForm: (typeof TAX_FORMS)[number]) {
  const others = await db.select().from(moneyIncomeSetups).where(eq(moneyIncomeSetups.person, person));
  const rows = [...others.filter((row) => row.validFrom !== validFrom), { validFrom, taxForm }].sort((a, b) => a.validFrom.localeCompare(b.validFrom));
  const isMidYearChange = rows.some((row, index) => index > 0 && row.taxForm !== rows[index - 1].taxForm && !isJanuary(row.validFrom));
  if (isMidYearChange) throw new Error(TAX_FORM_CHANGE_NOT_JANUARY);
}

export async function saveIncomeSetupAction(input: unknown) {
  return createSafeAction(incomeSetupSchema, async ({ person, validFrom, ...values }) => {
    await signedInPartner();
    await assertTaxFormChangesOnlyInJanuary(person, validFrom, values.taxForm);
    const row = { ...values, ryczaltRatePercent: values.taxForm === "ryczalt" ? values.ryczaltRatePercent : null };
    await db.insert(moneyIncomeSetups).values({ person, validFrom, ...row })
      .onConflictDoUpdate({ target: [moneyIncomeSetups.person, moneyIncomeSetups.validFrom], set: row });
    revalidatePath("/");
  })(input);
}

const contributionSettingsSchema = z.object({ basis: z.enum(SPLIT_BASES) });

export async function saveContributionSettingsAction(input: unknown) {
  return createSafeAction(contributionSettingsSchema, async ({ basis }) => {
    await signedInPartner();
    await db.insert(moneyIncomeSplit).values({ id: 1, basis }).onConflictDoUpdate({ target: moneyIncomeSplit.id, set: { basis } });
    revalidatePath("/");
  })(input);
}

const warsawRentSchema = z.object({
  validFrom: z.string().regex(MONTH_PATTERN),
  rentCents: incomeCents,
  adminFeeCents: incomeCents,
  taxRatePercent: z.number().min(0).max(MAX_PERCENT),
});

export async function saveWarsawRentAction(input: unknown) {
  return createSafeAction(warsawRentSchema, async ({ validFrom, ...values }) => {
    await signedInPartner();
    await db.insert(moneyWarsawRent).values({ validFrom, ...values }).onConflictDoUpdate({ target: moneyWarsawRent.validFrom, set: values });
    revalidatePath("/");
  })(input);
}

const monthSchema = z.object({ month: z.string().regex(MONTH_PATTERN) });

export async function closeMonthAction(input: unknown) {
  return createSafeAction(monthSchema, async ({ month }) => {
    const partner = await signedInPartner();
    if (await db.query.moneyClosedMonths.findFirst({ where: eq(moneyClosedMonths.month, month) })) return;
    const [[setting], setups, entries] = await Promise.all([
      db.select().from(moneyIncomeSplit), db.select().from(moneyIncomeSetups), db.select().from(moneyIncomeEntries),
    ]);
    const basis = setting?.basis ?? DEFAULT_SPLIT_BASIS;
    const split = currentSplit({ month, basis, setups, entries });
    if (!split) throw new Error(NO_SPLIT);
    await db.insert(moneyClosedMonths).values({
      month, basis, monthCount: split.monthCount,
      patrykAverageNetCents: split.averageNetCents.Patryk, marlenaAverageNetCents: split.averageNetCents.Marlena,
      patrykShare: split.shares.Patryk, marlenaShare: split.shares.Marlena, closedBy: partner, closedAt: serverNow(),
    }).onConflictDoNothing();
    revalidatePath("/");
  })(input);
}

export async function reopenMonthAction(input: unknown) {
  return createSafeAction(monthSchema, async ({ month }) => {
    await signedInPartner();
    await db.delete(moneyClosedMonths).where(eq(moneyClosedMonths.month, month));
    revalidatePath("/");
  })(input);
}

const balanceCents = z.number().int().min(0).max(MAX_EXPENSE_CENTS);

export async function addBalanceCheckAction(input: unknown) {
  return createSafeAction(z.object({ checkedOn: z.iso.date().refine((date) => date <= madridDate(serverNow())), balanceCents, paidInCents: balanceCents }), async (values) => {
    const enteredBy = await signedInPartner();
    const [{ latest }] = await db.select({ latest: sql<string | null>`max(${moneyBalanceChecks.checkedOn})` }).from(moneyBalanceChecks);
    if (latest && values.checkedOn <= latest) throw new Error("A balance check must be after the latest one.");
    await db.insert(moneyBalanceChecks).values({ ...values, enteredBy, createdAt: serverNow() });
    revalidatePath("/");
  })(input);
}

export async function deleteBalanceCheckAction(input: unknown) {
  return createSafeAction(z.object({ id: z.number().int() }), async ({ id }) => {
    await signedInPartner();
    await db.transaction(async (tx) => {
      const check = await tx.query.moneyBalanceChecks.findFirst({ where: eq(moneyBalanceChecks.id, id) });
      if (!check) return;
      // The money paid in before a deleted check still reached the account, so the next check carries it.
      const next = await tx.query.moneyBalanceChecks.findFirst({ where: gt(moneyBalanceChecks.checkedOn, check.checkedOn), orderBy: moneyBalanceChecks.checkedOn });
      if (next) await tx.update(moneyBalanceChecks).set({ paidInCents: next.paidInCents + check.paidInCents }).where(eq(moneyBalanceChecks.id, next.id));
      await tx.delete(moneyBalanceChecks).where(eq(moneyBalanceChecks.id, id));
    });
    revalidatePath("/");
  })(input);
}

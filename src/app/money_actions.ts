"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { and, eq, inArray, isNotNull, sql } from "drizzle-orm";
import { db } from "@/db";
import { moneyCategories, moneyExpenseChanges, moneyExpenses, moneyPlan } from "@/db/schema";
import { createSafeAction } from "@/lib/actions/safe_action";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";
import { serverNow } from "@/lib/server_clock";
import { changedFields, MAX_EXPENSE_CENTS, NOTE_MAX_LENGTH, PAYERS } from "@/lib/money/expense_rules";
import { MONTH_PATTERN } from "@/lib/money/month_budget";

const expenseSchema = z.object({
  amountCents: z.number().int().positive().max(MAX_EXPENSE_CENTS),
  categoryId: z.number().int(),
  spentOn: z.iso.date(),
  note: z.string().trim().max(NOTE_MAX_LENGTH).transform((note) => note || null),
  paidBy: z.enum(PAYERS),
});

async function signedInPartner() {
  const partner = await verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!partner) throw new Error("Authentication required to change expenses.");
  return partner;
}

/** A subcategory (not a group) that is visible, or the one this expense already has. */
function assertUsableCategory(category: typeof moneyCategories.$inferSelect | undefined, currentCategoryId?: number) {
  if (!category?.parentId || (category.isHidden && category.id !== currentCategoryId)) throw new Error("Unknown category.");
}

export async function addExpenseAction(input: unknown) {
  return createSafeAction(expenseSchema, async (values) => {
    const partner = await signedInPartner();
    assertUsableCategory(await db.query.moneyCategories.findFirst({ where: eq(moneyCategories.id, values.categoryId) }));
    const now = serverNow();
    await db.transaction(async (tx) => {
      const [{ id }] = await tx.insert(moneyExpenses).values({ ...values, enteredBy: partner, createdAt: now, updatedAt: now }).returning({ id: moneyExpenses.id });
      await tx.insert(moneyExpenseChanges).values({ expenseId: id, changedBy: partner, changedAt: now, action: "add", newValues: JSON.stringify(values) });
    });
    revalidatePath("/");
  })(input);
}

export async function editExpenseAction(input: unknown) {
  return createSafeAction(expenseSchema.extend({ id: z.number().int() }), async ({ id, ...values }) => {
    const partner = await signedInPartner();
    const now = serverNow();
    await db.transaction(async (tx) => {
      const expense = await tx.query.moneyExpenses.findFirst({ where: eq(moneyExpenses.id, id) });
      if (!expense || expense.isDeleted) throw new Error("Expense not found.");
      assertUsableCategory(await tx.query.moneyCategories.findFirst({ where: eq(moneyCategories.id, values.categoryId) }), expense.categoryId);
      const change = changedFields(expense, values);
      if (!change) return;
      await tx.update(moneyExpenses).set({ ...values, updatedAt: now }).where(eq(moneyExpenses.id, id));
      await tx.insert(moneyExpenseChanges).values({
        expenseId: id, changedBy: partner, changedAt: now, action: "edit",
        oldValues: JSON.stringify(change.oldValues), newValues: JSON.stringify(change.newValues),
      });
    });
    revalidatePath("/");
  })(input);
}

function setDeleted(isDeleted: boolean) {
  return createSafeAction(z.object({ id: z.number().int() }), async ({ id }) => {
    const partner = await signedInPartner();
    const now = serverNow();
    await db.transaction(async (tx) => {
      const updated = await tx.update(moneyExpenses)
        .set({ isDeleted, deletedAt: isDeleted ? now : null, updatedAt: now })
        .where(and(eq(moneyExpenses.id, id), eq(moneyExpenses.isDeleted, !isDeleted)))
        .returning({ id: moneyExpenses.id });
      if (!updated.length) throw new Error("Expense not found.");
      await tx.insert(moneyExpenseChanges).values({ expenseId: id, changedBy: partner, changedAt: now, action: isDeleted ? "delete" : "restore" });
    });
    revalidatePath("/");
  });
}

export async function deleteExpenseAction(input: unknown) {
  return setDeleted(true)(input);
}

export async function restoreExpenseAction(input: unknown) {
  return setDeleted(false)(input);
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
    await db.insert(moneyPlan).values(amounts.map((amount) => ({ month, ...amount })))
      .onConflictDoUpdate({ target: [moneyPlan.month, moneyPlan.categoryId], set: { amountCents: sql`excluded.amount_cents` } });
    revalidatePath("/");
  })(input);
}

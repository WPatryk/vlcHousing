"use server";

import { z } from "zod";
import { and, asc, eq, gt, isNotNull, isNull, or } from "drizzle-orm";
import { db } from "@/db";
import { moneyExpenses, shoppingItems, shoppingThings } from "@/db/schema";
import { createSafeAction } from "@/lib/actions/safe_action";
import { signedInPartner } from "@/lib/signed_in_partner";
import { daysBefore, madridDate, MAX_EXPENSE_CENTS, NOTE_MAX_LENGTH } from "@/lib/money/expense_rules";
import { serverNow } from "@/lib/server_clock";
import { EXPENSE_NOT_FOUND, THING_LINK_MAX_LENGTH, THING_PRIORITIES } from "@/lib/shopping/things";
import { ALREADY_ON_LIST, isBoughtToday, isOpenDuplicate, ITEM_DETAIL_MAX_LENGTH, ITEM_NAME_MAX_LENGTH, USUAL_ITEMS_DAYS, usualItems } from "@/lib/shopping/items";

/** Wide enough for "bought today" in Madrid at any UTC offset; rows are then filtered to the exact day. */
const BOUGHT_LOOKBACK_DAYS = 2;

const optionalText = z.string().trim().max(ITEM_DETAIL_MAX_LENGTH).transform((text) => text || null);
const itemSchema = z.object({
  id: z.uuid(),
  name: z.string().trim().min(1).max(ITEM_NAME_MAX_LENGTH),
  amount: optionalText,
  shop: optionalText,
});

async function assertNotOnList(name: string, exceptId?: string) {
  const open = await db.select({ id: shoppingItems.id, name: shoppingItems.name, boughtAt: shoppingItems.boughtAt }).from(shoppingItems).where(isNull(shoppingItems.boughtAt));
  if (isOpenDuplicate(open, name, exceptId)) throw new Error(ALREADY_ON_LIST);
}

export async function listShoppingAction() {
  return createSafeAction(z.undefined(), async () => {
    await signedInPartner();
    const now = serverNow();
    const today = madridDate(now);
    const [items, shops, history, things] = await Promise.all([
      db.select().from(shoppingItems)
        .where(or(isNull(shoppingItems.boughtAt), gt(shoppingItems.boughtAt, daysBefore(today, BOUGHT_LOOKBACK_DAYS))))
        .orderBy(asc(shoppingItems.createdAt), asc(shoppingItems.name)),
      db.selectDistinct({ shop: shoppingItems.shop }).from(shoppingItems).where(isNotNull(shoppingItems.shop)).orderBy(asc(shoppingItems.shop)),
      db.select({ name: shoppingItems.name, boughtAt: shoppingItems.boughtAt }).from(shoppingItems).where(gt(shoppingItems.boughtAt, daysBefore(today, USUAL_ITEMS_DAYS + 1))),
      db.select().from(shoppingThings).orderBy(asc(shoppingThings.createdAt), asc(shoppingThings.id)),
    ]);
    return {
      items: items.filter((item) => item.boughtAt === null || isBoughtToday(item, today)),
      shops: shops.map((row) => row.shop!),
      usual: usualItems(history, today),
      things: things.sort((a, b) => THING_PRIORITIES.indexOf(a.priority) - THING_PRIORITIES.indexOf(b.priority)),
    };
  })(undefined);
}

export async function addShoppingItemAction(input: unknown) {
  return createSafeAction(itemSchema, async (item) => {
    const partner = await signedInPartner();
    if (await db.query.shoppingItems.findFirst({ where: eq(shoppingItems.id, item.id) })) return;
    await assertNotOnList(item.name);
    const now = serverNow();
    await db.insert(shoppingItems).values({ ...item, createdBy: partner, createdAt: now, updatedAt: now }).onConflictDoNothing();
  })(input);
}

export async function editShoppingItemAction(input: unknown) {
  return createSafeAction(itemSchema, async ({ id, ...values }) => {
    await signedInPartner();
    const current = await db.query.shoppingItems.findFirst({ where: eq(shoppingItems.id, id) });
    if (!current || (current.name === values.name && current.amount === values.amount && current.shop === values.shop)) return;
    if (current.boughtAt === null) await assertNotOnList(values.name, id);
    await db.update(shoppingItems).set({ ...values, updatedAt: serverNow() }).where(eq(shoppingItems.id, id));
  })(input);
}

export async function tickShoppingItemAction(input: unknown) {
  return createSafeAction(z.object({ id: z.uuid(), isBought: z.boolean() }), async ({ id, isBought }) => {
    const partner = await signedInPartner();
    const now = serverNow();
    if (!isBought) {
      const current = await db.query.shoppingItems.findFirst({ where: eq(shoppingItems.id, id) });
      if (!current || !isBoughtToday(current, madridDate(now))) return;
    }
    await db.update(shoppingItems)
      .set({ boughtAt: isBought ? now : null, boughtBy: isBought ? partner : null, updatedAt: now })
      .where(and(eq(shoppingItems.id, id), isBought ? isNull(shoppingItems.boughtAt) : isNotNull(shoppingItems.boughtAt)));
  })(input);
}

export async function deleteShoppingItemAction(input: unknown) {
  return createSafeAction(z.object({ id: z.uuid() }), async ({ id }) => {
    await signedInPartner();
    await db.delete(shoppingItems).where(eq(shoppingItems.id, id));
  })(input);
}

const thingSchema = z.object({
  name: z.string().trim().min(1).max(ITEM_NAME_MAX_LENGTH),
  priceCents: z.number().int().positive().max(MAX_EXPENSE_CENTS),
  link: z.union([z.literal(""), z.httpUrl().max(THING_LINK_MAX_LENGTH)]).transform((link) => link || null),
  priority: z.enum(THING_PRIORITIES),
  note: z.string().trim().max(NOTE_MAX_LENGTH).transform((text) => text || null),
});

export async function addThingAction(input: unknown) {
  return createSafeAction(thingSchema, async (thing) => {
    const partner = await signedInPartner();
    const now = serverNow();
    await db.insert(shoppingThings).values({ ...thing, createdBy: partner, createdAt: now, updatedAt: now });
  })(input);
}

export async function editThingAction(input: unknown) {
  return createSafeAction(thingSchema.extend({ id: z.number().int() }), async ({ id, ...thing }) => {
    await signedInPartner();
    await db.update(shoppingThings).set({ ...thing, updatedAt: serverNow() }).where(eq(shoppingThings.id, id));
  })(input);
}

export async function deleteThingAction(input: unknown) {
  return createSafeAction(z.object({ id: z.number().int() }), async ({ id }) => {
    await signedInPartner();
    await db.delete(shoppingThings).where(eq(shoppingThings.id, id));
  })(input);
}

export async function buyThingAction(input: unknown) {
  return createSafeAction(z.object({ id: z.number().int(), expenseId: z.number().int() }), async ({ id, expenseId }) => {
    await signedInPartner();
    if (!await db.query.moneyExpenses.findFirst({ where: eq(moneyExpenses.id, expenseId) })) throw new Error(EXPENSE_NOT_FOUND);
    await db.update(shoppingThings).set({ boughtExpenseId: expenseId, updatedAt: serverNow() })
      .where(and(eq(shoppingThings.id, id), isNull(shoppingThings.boughtExpenseId)));
  })(input);
}

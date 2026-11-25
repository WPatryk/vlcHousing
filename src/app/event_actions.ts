"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { events } from "@/db/schema";
import { createSafeAction } from "@/lib/actions/safe_action";
import { signedInPartner } from "@/lib/signed_in_partner";
import { serverNow } from "@/lib/server_clock";
import { EXPENSE_CHANGED } from "@/lib/money/expense_rules";
import { NOTE_MAX_LENGTH, OWNERS, REMINDERS, REPEATS, TITLE_MAX_LENGTH } from "@/lib/calendar";

const byId = z.object({ id: z.number().int() });

const eventSchema = z.object({
  title: z.string().trim().min(1).max(TITLE_MAX_LENGTH),
  date: z.iso.date(),
  startTime: z.union([z.iso.time({ precision: -1 }), z.literal("").transform(() => null)]),
  assignedTo: z.enum(OWNERS),
  repeat: z.union([z.enum(REPEATS), z.literal("").transform(() => null)]),
  reminder: z.enum(REMINDERS),
  note: z.string().trim().max(NOTE_MAX_LENGTH).transform((note) => note || null),
});

export async function addEventAction(input: unknown) {
  return createSafeAction(eventSchema, async (values) => {
    const createdBy = await signedInPartner();
    const now = serverNow();
    await db.insert(events).values({ ...values, createdBy, createdAt: now, updatedAt: now });
    revalidatePath("/");
  })(input);
}

export async function editEventAction(input: unknown) {
  return createSafeAction(z.intersection(eventSchema, byId.extend({ updatedAt: z.string() })), async ({ id, updatedAt, ...values }) => {
    await signedInPartner();
    const event = await db.query.events.findFirst({ where: eq(events.id, id) });
    if (!event) throw new Error("Unknown event.");
    if (event.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
    await db.update(events).set({ ...values, updatedAt: serverNow() }).where(eq(events.id, id));
    revalidatePath("/");
  })(input);
}

export async function deleteEventAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    await db.delete(events).where(eq(events.id, id));
    revalidatePath("/");
  })(input);
}

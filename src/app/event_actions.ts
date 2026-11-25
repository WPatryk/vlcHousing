"use server";

import { z } from "zod";
import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { events } from "@/db/schema";
import { createSafeAction } from "@/lib/actions/safe_action";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";
import { serverNow } from "@/lib/server_clock";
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

async function signedInPartner() {
  const partner = await verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!partner) throw new Error("Authentication required to change events.");
  return partner;
}

export async function addEventAction(input: unknown) {
  return createSafeAction(eventSchema, async (values) => {
    const createdBy = await signedInPartner();
    const now = serverNow();
    await db.insert(events).values({ ...values, createdBy, createdAt: now, updatedAt: now });
    revalidatePath("/");
  })(input);
}

export async function editEventAction(input: unknown) {
  return createSafeAction(z.intersection(eventSchema, byId), async ({ id, ...values }) => {
    await signedInPartner();
    if (!(await db.query.events.findFirst({ where: eq(events.id, id) }))) throw new Error("Unknown event.");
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

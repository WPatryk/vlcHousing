"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { ideas } from "@/db/schema";
import { createSafeAction } from "@/lib/actions/safe_action";
import { signedInPartner } from "@/lib/signed_in_partner";
import { serverNow } from "@/lib/server_clock";
import { EXPENSE_CHANGED, madridDate, NOTE_MAX_LENGTH } from "@/lib/money/expense_rules";
import { IDEA_LINK_MAX_LENGTH, IDEA_TEXT_MAX_LENGTH, IDEA_TYPES } from "@/lib/ideas";

const optionalText = (maxLength: number) => z.string().trim().max(maxLength).transform((text) => text || null);
const byId = z.object({ id: z.number().int() });
const loadedIdea = byId.extend({ updatedAt: z.string() });

const ideaSchema = z.object({
  title: z.string().trim().min(1).max(IDEA_TEXT_MAX_LENGTH),
  type: z.enum(IDEA_TYPES),
  timing: optionalText(IDEA_TEXT_MAX_LENGTH),
  place: optionalText(IDEA_LINK_MAX_LENGTH),
  note: optionalText(NOTE_MAX_LENGTH),
  link: z.union([z.literal(""), z.httpUrl().max(IDEA_LINK_MAX_LENGTH)]).transform((link) => link || null),
});

async function checkUnchanged({ id, updatedAt }: z.infer<typeof loadedIdea>) {
  const idea = await db.query.ideas.findFirst({ where: eq(ideas.id, id) });
  if (!idea) throw new Error("Unknown idea.");
  if (idea.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
}

export async function addIdeaAction(input: unknown) {
  return createSafeAction(ideaSchema, async (values) => {
    const createdBy = await signedInPartner();
    const now = serverNow();
    await db.insert(ideas).values({ ...values, createdBy, createdAt: now, updatedAt: now });
    revalidatePath("/");
  })(input);
}

export async function editIdeaAction(input: unknown) {
  return createSafeAction(z.intersection(ideaSchema, loadedIdea), async ({ id, updatedAt, ...values }) => {
    await signedInPartner();
    await checkUnchanged({ id, updatedAt });
    await db.update(ideas).set({ ...values, updatedAt: serverNow() }).where(eq(ideas.id, id));
    revalidatePath("/");
  })(input);
}

/** "Byliśmy" stores today's Madrid date; "Przywróć" clears it. */
export async function setIdeaDoneAction(input: unknown) {
  return createSafeAction(loadedIdea.extend({ isDone: z.boolean() }), async ({ id, updatedAt, isDone }) => {
    await signedInPartner();
    await checkUnchanged({ id, updatedAt });
    const now = serverNow();
    await db.update(ideas).set({ doneOn: isDone ? madridDate(now) : null, updatedAt: now }).where(eq(ideas.id, id));
    revalidatePath("/");
  })(input);
}

export async function deleteIdeaAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    await db.delete(ideas).where(eq(ideas.id, id));
    revalidatePath("/");
  })(input);
}

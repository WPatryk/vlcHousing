"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { eq, not } from "drizzle-orm";
import { db } from "@/db";
import { paperItems, papers } from "@/db/schema";
import { createSafeAction } from "@/lib/actions/safe_action";
import { signedInPartner } from "@/lib/signed_in_partner";
import { serverNow } from "@/lib/server_clock";
import { EXPENSE_CHANGED } from "@/lib/money/expense_rules";
import { NOTE_MAX_LENGTH, OWNERS, TITLE_MAX_LENGTH } from "@/lib/calendar";
import { ADDRESS_MAX_LENGTH, LINK_MAX_LENGTH, PAPER_ITEM_MAX_LENGTH, PAPER_KINDS, templateChecklist } from "@/lib/papers/templates";

const orNull = <T extends z.ZodType>(schema: T) => z.union([schema, z.literal("").transform(() => null)]);
const byId = z.object({ id: z.number().int() });
const loadedPaper = byId.extend({ updatedAt: z.string() });
const itemTitle = z.string().trim().min(1).max(PAPER_ITEM_MAX_LENGTH);

const paperFields = z.object({
  title: z.string().trim().min(1).max(TITLE_MAX_LENGTH),
  assignedTo: z.enum(OWNERS),
  deadlineOn: orNull(z.iso.date()),
  appointmentOn: orNull(z.iso.date()),
  appointmentTime: orNull(z.iso.time({ precision: -1 })),
  appointmentAddress: z.string().trim().max(ADDRESS_MAX_LENGTH).transform((address) => address || null),
  appointmentLink: orNull(z.httpUrl().max(LINK_MAX_LENGTH)),
  note: z.string().trim().max(NOTE_MAX_LENGTH).transform((note) => note || null),
});
const hasDateForTime = (paper: { appointmentOn: string | null; appointmentTime: string | null }) => !paper.appointmentTime || paper.appointmentOn !== null;
const newPaper = paperFields.extend({ kind: orNull(z.enum(PAPER_KINDS)), language: z.enum(["en", "pl"]) }).refine(hasDateForTime, { path: ["appointmentTime"] });

async function getPaper(id: number) {
  const paper = await db.query.papers.findFirst({ where: eq(papers.id, id) });
  if (!paper) throw new Error("Unknown procedure.");
  return paper;
}

async function getUnchangedPaper({ id, updatedAt }: z.infer<typeof loadedPaper>) {
  const paper = await getPaper(id);
  if (paper.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
  return paper;
}

/** A template copies its documents list in the language on screen; "Inna" starts empty. */
export async function addPaperAction(input: unknown) {
  return createSafeAction(newPaper, async ({ language, ...values }) => {
    const createdBy = await signedInPartner();
    const now = serverNow();
    const checklist = values.kind ? templateChecklist(values.kind, language) : [];
    await db.transaction(async (tx) => {
      const [{ id }] = await tx.insert(papers).values({ ...values, createdBy, createdAt: now, updatedAt: now }).returning({ id: papers.id });
      if (checklist.length) await tx.insert(paperItems).values(checklist.map((title) => ({ paperId: id, title, createdBy, createdAt: now })));
    });
    revalidatePath("/");
  })(input);
}

export async function editPaperAction(input: unknown) {
  return createSafeAction(z.intersection(paperFields.refine(hasDateForTime, { path: ["appointmentTime"] }), loadedPaper), async ({ id, updatedAt, ...values }) => {
    await signedInPartner();
    await getUnchangedPaper({ id, updatedAt });
    await db.update(papers).set({ ...values, updatedAt: serverNow() }).where(eq(papers.id, id));
    revalidatePath("/");
  })(input);
}

export async function togglePaperAction(input: unknown) {
  return createSafeAction(loadedPaper, async ({ id, updatedAt }) => {
    await signedInPartner();
    const paper = await getUnchangedPaper({ id, updatedAt });
    const now = serverNow();
    await db.update(papers).set({ doneAt: paper.doneAt ? null : now, updatedAt: now }).where(eq(papers.id, id));
    revalidatePath("/");
  })(input);
}

export async function deletePaperAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    await db.batch([db.delete(paperItems).where(eq(paperItems.paperId, id)), db.delete(papers).where(eq(papers.id, id))]);
    revalidatePath("/");
  })(input);
}

export async function addPaperItemAction(input: unknown) {
  return createSafeAction(z.object({ paperId: z.number().int(), title: itemTitle }), async ({ paperId, title }) => {
    const createdBy = await signedInPartner();
    await getPaper(paperId);
    await db.insert(paperItems).values({ paperId, title, createdBy, createdAt: serverNow() });
    revalidatePath("/");
  })(input);
}

export async function renamePaperItemAction(input: unknown) {
  return createSafeAction(byId.extend({ title: itemTitle }), async ({ id, title }) => {
    await signedInPartner();
    await db.update(paperItems).set({ title }).where(eq(paperItems.id, id));
    revalidatePath("/");
  })(input);
}

export async function togglePaperItemAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    await db.update(paperItems).set({ isDone: not(paperItems.isDone) }).where(eq(paperItems.id, id));
    revalidatePath("/");
  })(input);
}

export async function deletePaperItemAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    await db.delete(paperItems).where(eq(paperItems.id, id));
    revalidatePath("/");
  })(input);
}

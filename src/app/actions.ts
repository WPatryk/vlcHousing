"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { pets, petTransitSteps, petTravel } from "@/db/schema";
import { createSafeAction } from "@/lib/actions/safe_action";
import { signedInPartner } from "@/lib/signed_in_partner";
import { serverNow } from "@/lib/server_clock";
import { EXPENSE_CHANGED, madridDate } from "@/lib/money/expense_rules";
import { NOTE_MAX_LENGTH, OWNERS, TITLE_MAX_LENGTH } from "@/lib/calendar";
import { CHIP_NUMBER_MAX_LENGTH, PET_STEP_STATUSES, petStepDueOn } from "@/lib/calculators/pet_transit_compliance";

const optionalText = (max: number) => z.string().trim().max(max).transform((text) => text || null);
const optionalDate = z.union([z.iso.date(), z.literal("").transform(() => null)]);
const byId = z.object({ id: z.number().int() });
const loaded = byId.extend({ updatedAt: z.string() });

const stepFields = z.object({
  title: z.string().trim().min(1).max(TITLE_MAX_LENGTH),
  targetDate: optionalDate,
  assignedTo: z.enum(OWNERS),
  status: z.enum(PET_STEP_STATUSES),
  description: optionalText(NOTE_MAX_LENGTH),
  complianceRule: optionalText(NOTE_MAX_LENGTH),
  notes: optionalText(NOTE_MAX_LENGTH),
});

const petFields = z.object({
  name: z.string().trim().min(1).max(TITLE_MAX_LENGTH),
  chipNumber: optionalText(CHIP_NUMBER_MAX_LENGTH),
  chipOn: optionalDate,
  rabiesOn: optionalDate,
  rabiesValidUntil: optionalDate,
  isRabiesBooster: z.boolean(),
});

const completedDateFor = (status: string, now: string) => status === "completed" ? madridDate(now) : null;

async function getUnchangedStep({ id, updatedAt }: z.infer<typeof loaded>) {
  const step = await db.query.petTransitSteps.findFirst({ where: eq(petTransitSteps.id, id) });
  if (!step) throw new Error("Unknown pet step.");
  if (step.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
  return step;
}

async function getFlightOn() {
  const travel = await db.query.petTravel.findFirst();
  if (!travel) throw new Error("Pet travel is missing.");
  return travel.flightOn;
}

export async function togglePetStepStatusAction(input: unknown) {
  return createSafeAction(loaded, async (input) => {
    await signedInPartner();
    const step = await getUnchangedStep(input);
    const now = serverNow();
    const status = step.status === "completed" ? "pending" : "completed";
    await db.update(petTransitSteps).set({ status, completedDate: completedDateFor(status, now), updatedAt: now }).where(eq(petTransitSteps.id, step.id));
    revalidatePath("/");
  })(input);
}

/** A seeded step stays counted from the flight until someone types a different date; a screen loaded before the flight moved is refused. */
export async function updatePetTransitStepAction(input: unknown) {
  return createSafeAction(z.intersection(stepFields, loaded.extend({ flightOn: z.iso.date() })), async ({ id, updatedAt, flightOn, targetDate, ...values }) => {
    await signedInPartner();
    const step = await getUnchangedStep({ id, updatedAt });
    if (flightOn !== await getFlightOn()) throw new Error(EXPENSE_CHANGED);
    const keepsFlightDate = step.daysFromFlight !== null && targetDate === petStepDueOn(step, flightOn);
    const now = serverNow();
    const completedDate = values.status === step.status ? step.completedDate : completedDateFor(values.status, now);
    await db.update(petTransitSteps)
      .set({ ...values, completedDate, updatedAt: now, ...(keepsFlightDate ? {} : { targetDate, daysFromFlight: null }) })
      .where(eq(petTransitSteps.id, id));
    revalidatePath("/");
  })(input);
}

export async function addPetTransitStepAction(input: unknown) {
  return createSafeAction(stepFields, async (values) => {
    await signedInPartner();
    const now = serverNow();
    await db.insert(petTransitSteps).values({ ...values, stepCode: `PET_STEP_${crypto.randomUUID()}`, completedDate: completedDateFor(values.status, now), updatedAt: now });
    revalidatePath("/");
  })(input);
}

export async function deletePetTransitStepAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    await db.delete(petTransitSteps).where(eq(petTransitSteps.id, id));
    revalidatePath("/");
  })(input);
}

export async function savePetTravelAction(input: unknown) {
  return createSafeAction(z.object({ flightOn: z.iso.date(), updatedAt: z.string() }), async ({ flightOn, updatedAt }) => {
    await signedInPartner();
    const [saved] = await db.update(petTravel).set({ flightOn, updatedAt: serverNow() })
      .where(eq(petTravel.updatedAt, updatedAt)).returning({ id: petTravel.id });
    if (!saved) throw new Error(EXPENSE_CHANGED);
    revalidatePath("/");
  })(input);
}

export async function addPetAction(input: unknown) {
  return createSafeAction(petFields, async (values) => {
    const createdBy = await signedInPartner();
    const now = serverNow();
    await db.insert(pets).values({ ...values, createdBy, createdAt: now, updatedAt: now });
    revalidatePath("/");
  })(input);
}

export async function editPetAction(input: unknown) {
  return createSafeAction(z.intersection(petFields, loaded), async ({ id, updatedAt, ...values }) => {
    await signedInPartner();
    const pet = await db.query.pets.findFirst({ where: eq(pets.id, id) });
    if (!pet) throw new Error("Unknown pet.");
    if (pet.updatedAt !== updatedAt) throw new Error(EXPENSE_CHANGED);
    await db.update(pets).set({ ...values, updatedAt: serverNow() }).where(eq(pets.id, id));
    revalidatePath("/");
  })(input);
}

export async function deletePetAction(input: unknown) {
  return createSafeAction(byId, async ({ id }) => {
    await signedInPartner();
    await db.delete(pets).where(eq(pets.id, id));
    revalidatePath("/");
  })(input);
}

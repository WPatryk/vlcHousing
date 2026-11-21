"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/actions/safe_action";
import { planVersionSchema, TRIP_AUTH_ERROR } from "@/lib/actions/trip_validation";
import { computeSavedTrip, getTripArrival } from "@/lib/calculators/trip_settings";
import { claimPlanVersion } from "@/db/trip_version";
import { getSavedTrip, readTripSettings } from "@/db/trip_persistence";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  tripPlan, tripOvernightStays, tripCheckins,
  milestones,
  petTransitSteps,
  relocationExpenses,
  relocationProfile,
  NewRelocationProfile,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { PHASE_NAMES } from "@/lib/milestones/milestone_filters";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";

function pruneUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, v]) => v !== undefined)
  ) as Partial<T>;
}

export async function toggleMilestoneStatusAction(id: number, currentStatus: string) {
  const newStatus = currentStatus === "completed" ? "pending" : "completed";
  const completedDate = newStatus === "completed" ? new Date().toISOString().split("T")[0] : null;

  await db
    .update(milestones)
    .set({
      status: newStatus,
      completedDate,
    })
    .where(eq(milestones.id, id));

  revalidatePath("/");
  return { success: true, newStatus };
}

export async function addMilestoneAction(formData: {
  title: string;
  phaseId: number;
  track: string;
  targetDate: string;
  description?: string;
  priority?: string;
  assignedTo?: string;
  isPriorityT30?: boolean;
}) {
  const phase = PHASE_NAMES[formData.phaseId] || "Phase";

  await db.insert(milestones).values({
    title: formData.title,
    phaseId: formData.phaseId,
    phase,
    track: formData.track,
    targetDate: formData.targetDate,
    description: formData.description || null,
    priority: formData.priority || "high",
    assignedTo: formData.assignedTo || "Both",
    isPriorityT30: formData.isPriorityT30 ?? true,
    status: "pending",
  });

  revalidatePath("/");
  return { success: true };
}

export async function updateMilestoneAction(
  id: number,
  formData: {
    title?: string;
    phaseId?: number;
    track?: string;
    targetDate?: string;
    description?: string;
    priority?: string;
    assignedTo?: string;
    status?: string;
    isPriorityT30?: boolean;
  }
) {
  const updateData: {
    title?: string;
    phaseId?: number;
    phase?: string;
    track?: string;
    targetDate?: string;
    description?: string;
    priority?: string;
    assignedTo?: string;
    status?: string;
    completedDate?: string | null;
    isPriorityT30?: boolean;
  } = {};

  if (formData.title !== undefined) updateData.title = formData.title;
  if (formData.phaseId !== undefined) {
    updateData.phaseId = formData.phaseId;
    updateData.phase = PHASE_NAMES[formData.phaseId] || "Phase";
  }
  if (formData.track !== undefined) updateData.track = formData.track;
  if (formData.targetDate !== undefined) updateData.targetDate = formData.targetDate;
  if (formData.description !== undefined) updateData.description = formData.description;
  if (formData.priority !== undefined) updateData.priority = formData.priority;
  if (formData.assignedTo !== undefined) updateData.assignedTo = formData.assignedTo;
  if (formData.status !== undefined) {
    updateData.status = formData.status;
    updateData.completedDate =
      formData.status === "completed" ? new Date().toISOString().split("T")[0] : null;
  }
  if (formData.isPriorityT30 !== undefined) updateData.isPriorityT30 = formData.isPriorityT30;

  await db
    .update(milestones)
    .set(updateData)
    .where(eq(milestones.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function deleteMilestoneAction(id: number) {
  await db
    .delete(milestones)
    .where(eq(milestones.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function togglePetStepStatusAction(id: number, currentStatus: string) {
  const newStatus = currentStatus === "completed" ? "pending" : "completed";
  const completedDate = newStatus === "completed" ? new Date().toISOString().split("T")[0] : null;

  await db
    .update(petTransitSteps)
    .set({
      status: newStatus,
      completedDate,
    })
    .where(eq(petTransitSteps.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function updatePetTransitStepAction(
  id: number,
  formData: {
    title?: string;
    description?: string;
    targetDate?: string;
    completedDate?: string | null;
    status?: string;
    assignedTo?: string;
    complianceRule?: string;
    notes?: string;
    sortOrder?: number;
  }
) {
  const updateData = pruneUndefined(formData);
  if (formData.status !== undefined && formData.completedDate === undefined) {
    updateData.completedDate =
      formData.status === "completed" ? new Date().toISOString().split("T")[0] : null;
  }

  await db
    .update(petTransitSteps)
    .set(updateData)
    .where(eq(petTransitSteps.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function addPetTransitStepAction(formData: {
  title: string;
  stepCode?: string;
  description?: string;
  targetDate?: string;
  status?: string;
  assignedTo?: string;
  complianceRule?: string;
  notes?: string;
}) {
  const code = formData.stepCode || `PET_STEP_${Date.now()}`;
  await db.insert(petTransitSteps).values({
    stepCode: code,
    title: formData.title,
    description: formData.description || null,
    targetDate: formData.targetDate || null,
    status: formData.status || "pending",
    assignedTo: formData.assignedTo || "Marlena",
    complianceRule: formData.complianceRule || null,
    notes: formData.notes || null,
  });

  revalidatePath("/");
  return { success: true };
}

export async function deletePetTransitStepAction(id: number) {
  await db
    .delete(petTransitSteps)
    .where(eq(petTransitSteps.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function addRelocationExpenseAction(formData: {
  category: string;
  name: string;
  amountEur: number;
  amountOriginal?: number;
  currencyOriginal?: string;
  exchangeRateUsed?: number;
  paymentStatus: string;
  payer: string;
  notes?: string;
}) {
  await db.insert(relocationExpenses).values({
    category: formData.category,
    name: formData.name,
    amountEur: formData.amountEur,
    amountOriginal: formData.amountOriginal ?? formData.amountEur,
    currencyOriginal: formData.currencyOriginal || "EUR",
    exchangeRateUsed: formData.exchangeRateUsed ?? 4.30,
    paymentStatus: formData.paymentStatus || "estimated",
    payer: formData.payer || "Both",
    notes: formData.notes || null,
  });

  revalidatePath("/");
  return { success: true };
}

export async function updateRelocationExpenseAction(
  id: number,
  formData: {
    category?: string;
    name?: string;
    amountEur?: number;
    amountOriginal?: number;
    currencyOriginal?: string;
    exchangeRateUsed?: number;
    paymentStatus?: string;
    payer?: string;
    dueDate?: string;
    paidDate?: string;
    notes?: string;
  }
) {
  await db
    .update(relocationExpenses)
    .set(pruneUndefined(formData))
    .where(eq(relocationExpenses.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function deleteRelocationExpenseAction(id: number) {
  await db
    .delete(relocationExpenses)
    .where(eq(relocationExpenses.id, id));

  revalidatePath("/");
  return { success: true };
}

export async function getRelocationProfileAction() {
  const profile = await db.query.relocationProfile.findFirst();
  if (profile) return profile;

  const [created] = await db
    .insert(relocationProfile)
    .values({
      moveDate: (await getSavedTrip()).arrivalAt.slice(0, 10),
      originCity: "Warsaw",
      originCountry: "Poland",
      destinationCity: "Valencia",
      destinationCountry: "Spain",
      petsCount: 2,
      petsType: "cats",
      petNames: "Mimi & Gucio",
      vehicleModel: "Skoda Octavia Combi",
      vehicleMaxPayloadKg: 450.0,
      trunkCapacityKg: 180.0,
      passengerWeightKg: 160.0,
      patrykMonthlyIncomePln: 26000.0,
      marlenaMonthlyIncomePln: 12000.0,
      warsawApartmentRentPln: 3000.0,
      warsawApartmentAdminFeePln: 800.0,
      warsawRyczaltTaxRate: 0.085,
      liquidReservesEur: 15000.0,
      exchangeRateEurPln: 4.30,
      hasCompletedOnboarding: true,
    })
    .returning();

  return created;
}

export async function updateRelocationProfileAction(formData: (Partial<RelocationProfileData> | Partial<NewRelocationProfile>) & { expectedPlanVersion?: number }) {
  return createSafeAction(z.looseObject({ moveDate: z.iso.date().optional(), expectedPlanVersion: planVersionSchema.optional(), roofBoxFitted: z.boolean().optional(),
    vehicleHeightWithBoxM: z.number().positive().nullable().optional(), roofLoadLimitKg: z.number().positive().optional(),
    roofBarsKg: z.number().nonnegative().optional(), roofBoxEmptyKg: z.number().nonnegative().optional(),
    roofBoxSpeedCapKmh: z.number().positive().optional(), loadedConsumptionLPer100Km: z.number().positive().optional(),
  }).superRefine((data, ctx) => {
    if (data.moveDate !== undefined && data.expectedPlanVersion === undefined) ctx.addIssue({ code: "custom", path: ["expectedPlanVersion"], message: "Reload the latest plan before saving the arrival date." });
  }), async () => {
  const partner = await verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!partner) throw new Error("Authentication required to update shared setup.");
  const { departureAt: _departure, arrivalAt: _arrival, expectedPlanVersion, ...profileInput } = formData as Partial<RelocationProfileData> & { expectedPlanVersion?: number };
  const result = await db.transaction(async tx => {
    const existing = await tx.query.relocationProfile.findFirst();
    const storedTrip = await tx.query.tripPlan.findFirst();
    if (!storedTrip) throw new Error("Household trip is missing");
    const isArrivalChange = profileInput.moveDate !== undefined && profileInput.moveDate !== storedTrip.arrivalAt.slice(0, 10);
    const currentTrip = profileInput.moveDate === undefined
      ? storedTrip
      : await claimPlanVersion(tx, planVersionSchema.parse(expectedPlanVersion), { shouldCapturePreviousPlan: isArrivalChange });
    const now = new Date().toISOString();
    let trip = currentTrip;
    if (isArrivalChange) {
      const date = z.iso.date().parse(profileInput.moveDate);
      const settings = readTripSettings(currentTrip);
      const pins = settings.pinnedAnchors.includes("days") ? ["arrival", "days"] : ["departure", "arrival"];
      const stays = await tx.select().from(tripOvernightStays).where(eq(tripOvernightStays.status, "locked"));
      const plan = computeSavedTrip({ ...settings, arrivalAt: `${date}${currentTrip.arrivalAt.slice(10)}`, pinnedAnchors: pins }, stays);
      [trip] = await tx.update(tripPlan).set({ ...plan, pinnedAnchors: plan.pinnedAnchors.join(","), updatedBy: partner, updatedAt: now }).where(eq(tripPlan.id, 1)).returning();
    }
    const updateData = { ...pruneUndefined(profileInput), moveDate: getTripArrival(trip).slice(0, 10), updatedAt: now, setupLastUpdatedBy: partner, setupLastUpdatedAt: now };
    const [profile] = existing
      ? await tx.update(relocationProfile).set(updateData).where(eq(relocationProfile.id, existing.id)).returning()
      : await tx.insert(relocationProfile).values(updateData).returning();
    return { ...profile, departureAt: trip.departureAt, arrivalAt: trip.arrivalAt, planVersion: trip.planVersion };
  });

  revalidatePath("/");
  return result;
  })(formData);
}

export async function saveRelocationProfileAction(formData: (RelocationProfileData | NewRelocationProfile) & { expectedPlanVersion?: number }) {
  return updateRelocationProfileAction(formData);
}

export async function completeOnboardingAction(formData?: (Partial<RelocationProfileData> | Partial<NewRelocationProfile>) & { expectedPlanVersion?: number }) {
  const payload = {
    ...(formData || {}),
    hasCompletedOnboarding: true,
  };
  return updateRelocationProfileAction(payload);
}

export async function saveSetupCoreAction(formData: Pick<RelocationProfileData, "moveDate" | "originCity" | "destinationCity"> & { expectedPlanVersion: number }) {
  return updateRelocationProfileAction({
    ...formData,
    setupCoreCompleted: true,
    hasCompletedOnboarding: true,
  });
}

async function requireTripPartner() {
  const partner = await verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!partner) throw new Error(TRIP_AUTH_ERROR);
  return partner;
}

export async function getTripStateAction() {
  return createSafeAction(z.object({}).strict(), async () => {
    await requireTripPartner();
    const [[plan], stays, checkins] = await db.batch([
      db.select().from(tripPlan), db.select().from(tripOvernightStays), db.select().from(tripCheckins).orderBy(tripCheckins.id),
    ]);
    if (!plan) throw new Error("Household trip is missing");
    return { plan, stays, checkins };
  })({});
}


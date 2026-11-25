"use server";

import { z } from "zod";
import { createSafeAction } from "@/lib/actions/safe_action";
import { revalidatePath } from "next/cache";
import { db } from "@/db";
import {
  petTransitSteps,
  relocationProfile,
  NewRelocationProfile,
} from "@/db/schema";
import { eq } from "drizzle-orm";
import { RelocationProfileData } from "@/lib/calculators/relocation_profile";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";

function pruneUndefined<T extends Record<string, any>>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([_, v]) => v !== undefined)
  ) as Partial<T>;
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

export async function getRelocationProfileAction() {
  const profile = await db.query.relocationProfile.findFirst();
  if (profile) return profile;

  const [created] = await db
    .insert(relocationProfile)
    .values({
      originCity: "Warsaw",
      originCountry: "Poland",
      destinationCity: "Valencia",
      destinationCountry: "Spain",
      petsCount: 2,
      petsType: "cats",
      petNames: "Mimi & Gucio",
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

const settingsProfileSchema = z.object({
  petsCount: z.number().int().nonnegative(),
  petsType: z.string(),
  petNames: z.string(),
}).partial();

export async function updateRelocationProfileAction(formData: Partial<RelocationProfileData> | Partial<NewRelocationProfile>) {
  return createSafeAction(settingsProfileSchema, async (profileInput) => {
  const partner = await verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!partner) throw new Error("Authentication required to update shared setup.");
  await db.transaction(async tx => {
    const existing = await tx.query.relocationProfile.findFirst();
    const now = new Date().toISOString();
    const updateData = { ...pruneUndefined(profileInput), updatedAt: now, setupLastUpdatedBy: partner, setupLastUpdatedAt: now };
    if (existing) await tx.update(relocationProfile).set(updateData).where(eq(relocationProfile.id, existing.id));
    else await tx.insert(relocationProfile).values(updateData);
  });

  revalidatePath("/");
  })(formData);
}

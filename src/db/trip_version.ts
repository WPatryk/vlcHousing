import { and, eq, sql } from "drizzle-orm";
import type { db } from "./index";
import { tripPlan } from "./schema";
import { PLAN_CHANGED_ERROR } from "@/lib/actions/trip_validation";

type TripTransaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

/** Claim the version before any plan/stay mutation; a failed transaction also rolls this back. */
export async function claimPlanVersion(tx: TripTransaction, expectedPlanVersion: number) {
  const [plan] = await tx.update(tripPlan).set({ planVersion: sql`${tripPlan.planVersion} + 1` })
    .where(and(eq(tripPlan.id, 1), eq(tripPlan.planVersion, expectedPlanVersion))).returning();
  if (!plan) throw new Error(PLAN_CHANGED_ERROR);
  return plan;
}

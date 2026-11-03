import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import {
  relocationProfile, transitLogs, transitReceipts, tripPlan, tripOvernightStays, tripCheckins,
  properties,
  viewings,
  cargoBoxes,
  cargoItems,
  milestones,
  petTransitSteps,
  relocationExpenses,
  neighborhoods,
  warsawApartmentItems,
} from "@/db/schema";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";
import { buildBackupSnapshot } from "@/lib/diagnostics/health";
import { translations } from "@/lib/i18n/translations";

async function isAuthorized(request: NextRequest): Promise<boolean> {
  const sessionCookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const partner = await verifyCookie(sessionCookie);
  if (partner) return true;

  if (process.env.NODE_ENV === "development" && !process.env.SESSION_SECRET) {
    return true;
  }

  const token = request.nextUrl.searchParams.get("token");
  if (token && process.env.CALENDAR_TOKEN && token === process.env.CALENDAR_TOKEN) {
    return true;
  }

  return false;
}

export async function GET(request: NextRequest) {
  const copy = translations[request.cookies.get("vlc_lang")?.value === "pl" ? "pl" : "en"].exportResponse;
  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { error: copy.signInToDownload },
      { status: 401 }
    );
  }

  try {
    const [
      allProperties,
      allViewings,
      allBoxes,
      allItems,
      allMilestones,
      allPetSteps,
      allExpenses,
      allNeighborhoods,
      allWarsawItems, allProfiles, allLogs, allReceipts, allPlans, allStays, allCheckins,
    ] = await Promise.all([
      db.select().from(properties),
      db.select().from(viewings),
      db.select().from(cargoBoxes),
      db.select().from(cargoItems),
      db.select().from(milestones),
      db.select().from(petTransitSteps),
      db.select().from(relocationExpenses),
      db.select().from(neighborhoods),
      db.select().from(warsawApartmentItems),
      db.select().from(relocationProfile), db.select().from(transitLogs), db.select().from(transitReceipts),
      db.select().from(tripPlan), db.select().from(tripOvernightStays), db.select().from(tripCheckins),
    ]);

    const snapshot = buildBackupSnapshot({
      properties: allProperties,
      viewings: allViewings,
      cargo_boxes: allBoxes,
      cargo_items: allItems,
      milestones: allMilestones,
      pet_transit_steps: allPetSteps,
      relocation_expenses: allExpenses,
      neighborhoods: allNeighborhoods,
      warsaw_apartment_items: allWarsawItems,
      relocation_profile: allProfiles, transit_logs: allLogs, transit_receipts: allReceipts,
      trip_plan: allPlans, trip_overnight_stays: allStays, trip_checkins: allCheckins,
    });

    const dateStr = new Date().toISOString().split("T")[0];
    const filename = `valencia-db-backup-${dateStr}.json`;

    return new NextResponse(JSON.stringify(snapshot, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (error) {
    console.error("Error generating database backup:", error);
    return NextResponse.json(
      { error: copy.backupFailed },
      { status: 500 }
    );
  }
}

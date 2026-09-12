import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { milestones } from "@/db/schema";
import { count } from "drizzle-orm";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";
import { getStorageEngineInfo, getSessionStatus } from "@/lib/diagnostics/health";

export async function GET(request: NextRequest) {
  const sessionCookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const partner = await verifyCookie(sessionCookie);
  const isDevBypass = process.env.NODE_ENV === "development" && !process.env.SESSION_SECRET;

  if (!partner && !isDevBypass) {
    return NextResponse.json({ error: "Unauthorized. Please log in to view diagnostics." }, { status: 401 });
  }

  const storageInfo = getStorageEngineInfo();
  const sessionInfo = getSessionStatus(partner, isDevBypass);

  const startTime = performance.now();
  let dbOk = false;
  let milestoneCount = 0;

  try {
    const result = await db.select({ count: count() }).from(milestones);
    milestoneCount = result[0]?.count ?? 0;
    dbOk = true;
  } catch (err) {
    console.error("Database health ping failed:", err);
    dbOk = false;
  }

  const latencyMs = Math.round(performance.now() - startTime);

  return NextResponse.json({
    status: dbOk ? "healthy" : "degraded",
    latencyMs,
    timestamp: new Date().toISOString(),
    storage: storageInfo,
    session: sessionInfo,
    stats: {
      milestonesTotal: milestoneCount,
    },
  });
}

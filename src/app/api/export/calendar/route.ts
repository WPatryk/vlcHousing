import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { milestones } from "@/db/schema";
import { generateIcsCalendar } from "@/lib/export/calendar";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const partner = searchParams.get("partner") || "all";

    const allMilestones = await db.select().from(milestones);
    const icsContent = generateIcsCalendar(allMilestones, { partner });

    const filename = `valencia-relocation-${partner}.ics`;

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (error) {
    console.error("Error generating .ics calendar export:", error);
    return NextResponse.json({ error: "Failed to generate calendar export" }, { status: 500 });
  }
}

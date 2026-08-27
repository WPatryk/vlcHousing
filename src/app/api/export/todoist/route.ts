import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { milestones } from "@/db/schema";
import { generateTodoistCsv } from "@/lib/export/todoist";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const partner = searchParams.get("partner") || "all";

    const allMilestones = await db.select().from(milestones);
    const csvContent = generateTodoistCsv(allMilestones, { partner });

    const filename = `valencia-relocation-todoist-${partner}.csv`;

    return new NextResponse(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (error) {
    console.error("Error generating Todoist CSV export:", error);
    return NextResponse.json({ error: "Failed to generate Todoist CSV export" }, { status: 500 });
  }
}

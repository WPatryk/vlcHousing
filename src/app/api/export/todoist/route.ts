import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { milestones } from "@/db/schema";
import { generateTodoistCsv } from "@/lib/export/todoist";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";
import { translations } from "@/lib/i18n/translations";

export async function GET(request: NextRequest) {
  const copy = translations[request.cookies.get("vlc_lang")?.value === "pl" ? "pl" : "en"].exportResponse;
  const partner = await verifyCookie(request.cookies.get(AUTH_COOKIE_NAME)?.value);
  if (!partner) {
    return NextResponse.json({ error: copy.signInToDownload }, { status: 401 });
  }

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
    return NextResponse.json({ error: copy.todoistFailed }, { status: 500 });
  }
}

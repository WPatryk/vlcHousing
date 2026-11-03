import { NextRequest, NextResponse } from "next/server";
import { db } from "@/db";
import { milestones } from "@/db/schema";
import { generateIcsCalendar } from "@/lib/export/calendar";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";
import { translations } from "@/lib/i18n/translations";

function checkTokenAuth(searchParams: URLSearchParams): boolean {
  const token = searchParams.get("token");
  const configuredToken = process.env.CALENDAR_TOKEN;
  return Boolean(configuredToken && token === configuredToken);
}

function isDevAuthBypass(): boolean {
  return (
    process.env.NODE_ENV === "development" &&
    !process.env.CALENDAR_TOKEN &&
    !process.env.SESSION_SECRET
  );
}

async function isAuthorized(request: NextRequest): Promise<boolean> {
  const { searchParams } = new URL(request.url);
  if (checkTokenAuth(searchParams)) {
    return true;
  }

  const sessionCookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const partner = await verifyCookie(sessionCookie);
  if (partner) {
    return true;
  }

  return isDevAuthBypass();
}

export async function GET(request: NextRequest) {
  const language = request.cookies.get("vlc_lang")?.value === "pl" ? "pl" : "en";
  const copy = translations[language].exportResponse;
  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { error: copy.calendarUnauthorized },
      { status: 401 }
    );
  }

  try {
    const { searchParams } = new URL(request.url);
    const partner = searchParams.get("partner") || "all";

    const allMilestones = await db.select().from(milestones);
    const icsContent = generateIcsCalendar(allMilestones, { partner, language });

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
    return NextResponse.json(
      { error: copy.calendarFailed },
      { status: 500 }
    );
  }
}

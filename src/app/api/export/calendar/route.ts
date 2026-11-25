import { NextRequest, NextResponse } from "next/server";
import { db, ensureDatabaseReady } from "@/db";
import { events, ideas, moneyBills, todos } from "@/db/schema";
import { feedEntries, generateIcsCalendar } from "@/lib/export/calendar";
import { madridDate } from "@/lib/money/expense_rules";
import { serverNow } from "@/lib/server_clock";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";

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
  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { error: "Unauthorized. Provide a valid ?token= or sign in." },
      { status: 401 }
    );
  }

  try {
    const language = new URL(request.url).searchParams.get("lang") === "en" ? "en" : "pl";
    const now = serverNow();
    await ensureDatabaseReady();
    const [bills, todoList, eventList, ideaList] = await Promise.all([db.select().from(moneyBills), db.select().from(todos), db.select().from(events), db.select().from(ideas)]);
    const icsContent = generateIcsCalendar(feedEntries({ bills, todos: todoList, events: eventList, ideas: ideaList }, madridDate(now), language), now);

    return new NextResponse(icsContent, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": 'attachment; filename="casita.ics"',
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  } catch (error) {
    console.error("Error generating .ics calendar export:", error);
    return NextResponse.json(
      { error: "Failed to generate calendar export" },
      { status: 500 }
    );
  }
}

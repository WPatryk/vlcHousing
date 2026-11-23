import { NextRequest, NextResponse } from "next/server";
import { client } from "@/db";
import { readFullSnapshot } from "@/db/backup";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";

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
  if (!(await isAuthorized(request))) {
    return NextResponse.json(
      { error: "Unauthorized. Please log in to download backups." },
      { status: 401 }
    );
  }

  try {
    const snapshot = await readFullSnapshot(client);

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
      { error: "Failed to generate database backup" },
      { status: 500 }
    );
  }
}

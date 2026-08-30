import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";

function isWhitelisted(pathname: string): boolean {
  if (pathname === "/login" || pathname === "/manifest.json") {
    return true;
  }
  if (pathname.startsWith("/icons/") || pathname.startsWith("/api/export/calendar")) {
    return true;
  }
  return false;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isWhitelisted(pathname)) {
    return NextResponse.next();
  }

  // Dev bypass if SESSION_SECRET is unset in local development
  if (process.env.NODE_ENV === "development" && !process.env.SESSION_SECRET) {
    return NextResponse.next();
  }

  const sessionCookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const partner = await verifyCookie(sessionCookie);

  if (!partner) {
    const loginUrl = new URL("/login", request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     */
    "/((?!_next/static|_next/image|favicon.ico).*)",
  ],
};

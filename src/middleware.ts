import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { AUTH_COOKIE_NAME, verifyCookie } from "@/lib/auth";

export function isWhitelisted(pathname: string): boolean {
  if (
    pathname === "/login" ||
    pathname === "/manifest.json" ||
    pathname === "/sw.js"
  ) {
    return true;
  }
  if (
    pathname.startsWith("/icons/") ||
    pathname.startsWith("/api/export/") ||
    pathname === "/api/diagnostics/health"
  ) {
    return true;
  }
  return false;
}

export function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set(
    "Strict-Transport-Security",
    "max-age=63072000; includeSubDomains; preload"
  );
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=(self), payment=(), usb=()"
  );
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (isWhitelisted(pathname)) {
    return applySecurityHeaders(NextResponse.next());
  }

  // Dev bypass if SESSION_SECRET is unset in local development
  if (process.env.NODE_ENV === "development" && !process.env.SESSION_SECRET) {
    return applySecurityHeaders(NextResponse.next());
  }

  const sessionCookie = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const partner = await verifyCookie(sessionCookie);

  if (!partner) {
    const loginUrl = new URL("/login", request.url);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  return applySecurityHeaders(NextResponse.next());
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

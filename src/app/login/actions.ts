"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, signCookie, verifyPartnerPin, Partner } from "@/lib/auth";
import { authRateLimiter, getClientIp } from "@/lib/rate_limit";

export type LoginState = {
  error?: string;
  remainingAttempts?: number;
  retryAfterSeconds?: number;
};

export async function loginAction(
  _prevState: LoginState | undefined,
  formData: FormData
): Promise<LoginState> {
  const headerStore = await headers();
  const clientIp = getClientIp(headerStore);

  // Check rate limit status
  const limitStatus = authRateLimiter.checkRateLimit(clientIp);
  if (!limitStatus.allowed || limitStatus.lockedOut) {
    const seconds = limitStatus.retryAfterSeconds ?? 60;
    return {
      error: `Too many failed attempts. Account locked out. Please try again in ${seconds} seconds.`,
      remainingAttempts: 0,
      retryAfterSeconds: seconds,
    };
  }

  const partner = formData.get("partner") as Partner | null;
  const pin = formData.get("pin") as string | null;

  if (!partner || !pin) {
    return { error: "Please select a partner and enter your 4-digit PIN." };
  }

  if (partner !== "Patryk" && partner !== "Marlena") {
    return { error: "Invalid partner selection." };
  }

  const isValidPin = await verifyPartnerPin(pin, partner);
  if (!isValidPin) {
    const failStatus = authRateLimiter.recordFailedAttempt(clientIp);
    if (failStatus.lockedOut) {
      const seconds = failStatus.retryAfterSeconds ?? 60;
      return {
        error: `Too many failed attempts. Account locked out for ${seconds} seconds.`,
        remainingAttempts: 0,
        retryAfterSeconds: seconds,
      };
    }
    const remaining = failStatus.remainingAttempts;
    return {
      error: `Incorrect PIN code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining before temporary lockout.`,
      remainingAttempts: remaining,
    };
  }

  // Reset rate limit counter on successful login
  authRateLimiter.resetRateLimit(clientIp);

  const cookieValue = await signCookie(partner);
  const cookieStore = await cookies();

  cookieStore.set(AUTH_COOKIE_NAME, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 90 * 24 * 60 * 60, // 90 days
    path: "/",
  });

  redirect("/");
}

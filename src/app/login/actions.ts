"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_COOKIE_NAME, signCookie, Partner } from "@/lib/auth";

export type LoginState = {
  error?: string;
};

function getExpectedPin(partner: Partner): string {
  if (partner === "Patryk") {
    return process.env.APP_PIN_PATRYK || "0070";
  }
  return process.env.APP_PIN_MARLENA || "5678";
}

export async function loginAction(
  _prevState: LoginState | undefined,
  formData: FormData
): Promise<LoginState> {
  const partner = formData.get("partner") as Partner | null;
  const pin = formData.get("pin") as string | null;

  if (!partner || !pin) {
    return { error: "Please select a partner and enter your 4-digit PIN." };
  }

  if (partner !== "Patryk" && partner !== "Marlena") {
    return { error: "Invalid partner selection." };
  }

  const expectedPin = getExpectedPin(partner);
  if (pin !== expectedPin) {
    return { error: "Incorrect PIN code. Please try again." };
  }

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

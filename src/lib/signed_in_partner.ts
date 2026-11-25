import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyCookie } from "./auth";

export const AUTHENTICATION_REQUIRED = "Authentication required.";

export async function signedInPartner() {
  const partner = await verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!partner) throw new Error(AUTHENTICATION_REQUIRED);
  return partner;
}

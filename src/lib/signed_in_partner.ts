import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyCookie } from "./auth";

export async function signedInPartner() {
  const partner = await verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
  if (!partner) throw new Error("Authentication required.");
  return partner;
}

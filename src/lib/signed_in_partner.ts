import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyCookie } from "./auth";

export const AUTHENTICATION_REQUIRED = "Authentication required.";

export async function findSignedInPartner() {
  return verifyCookie((await cookies()).get(AUTH_COOKIE_NAME)?.value);
}

export async function signedInPartner() {
  const partner = await findSignedInPartner();
  if (!partner) throw new Error(AUTHENTICATION_REQUIRED);
  return partner;
}

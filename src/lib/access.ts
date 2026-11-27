import "server-only";
import { cookies } from "next/headers";
import { ACCESS_COOKIE, issueToken, validToken } from "./access-token";

export { codeMatches } from "./access-token";

export async function hasAccess() {
  return validToken((await cookies()).get(ACCESS_COOKIE)?.value);
}

export async function grantAccess() {
  const token = issueToken();
  if (!token) throw new Error("WORKSHOP_CODE or ACCESS_SECRET is not set");
  (await cookies()).set(ACCESS_COOKIE, token.value, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    expires: token.expires,
  });
}

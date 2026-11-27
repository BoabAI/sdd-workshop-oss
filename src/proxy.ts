import type { NextRequest } from "next/server";
import { ACCESS_COOKIE, validToken } from "@/lib/access-token";

function isEventStream(pathname: string) {
  return /^\/api\/build\/[^/]+\/events$/.test(pathname);
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/api/") &&
    pathname !== "/api/access" &&
    !isEventStream(pathname) &&
    !validToken(request.cookies.get(ACCESS_COOKIE)?.value)
  ) {
    return Response.json(
      { error: "Enter the workshop code to continue." },
      { status: 401 },
    );
  }
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|.*\\.[a-z0-9]+$).*)"],
};

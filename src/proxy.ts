import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";

const SESSION_COOKIE = "la_sid"; // visitor session id
const ATTR_COOKIE = "la_ref";   // affiliate attribution code (30-day)

export async function proxy(request: NextRequest) {
  const { pathname, searchParams } = request.nextUrl;
  const response = NextResponse.next();

  // ── Ensure visitor session ID exists ───────────────────────────────────────
  if (!request.cookies.get(SESSION_COOKIE)) {
    const sessionId = crypto.randomUUID();
    response.cookies.set(SESSION_COOKIE, sessionId, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 90, // 90 days
      path: "/",
    });
  }

  // ── Capture referral code from query param ─────────────────────────────────
  const refCode = searchParams.get("ref");
  if (refCode && !request.cookies.get(ATTR_COOKIE)) {
    response.cookies.set(ATTR_COOKIE, refCode, {
      httpOnly: true,
      sameSite: "lax",
      maxAge: 60 * 60 * 24 * 30, // 30-day attribution window
      path: "/",
    });
  }

  // ── Protected routes ───────────────────────────────────────────────────────
  const isAdminRoute = pathname.startsWith("/admin");
  const isAffiliateRoute = pathname.startsWith("/affiliate");
  const isDashboard = isAdminRoute || isAffiliateRoute;

  if (isDashboard) {
    const session = await auth.api.getSession({ headers: request.headers });
    if (!session) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    if (isAdminRoute && session.user.role !== "admin") {
      return NextResponse.redirect(new URL("/affiliate", request.url));
    }
    if (isAffiliateRoute && session.user.role === "client") {
      return NextResponse.redirect(new URL("/", request.url));
    }
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!api|_next/static|_next/image|favicon.ico).*)",
  ],
};

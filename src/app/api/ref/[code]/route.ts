import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { affiliateProfiles, attributions, eventLog } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { hashIp, getSessionId, getDeviceType } from "@/lib/tracking";
import { captureServerEvent } from "@/lib/posthog";
import { ensureVisitorSession } from "@/lib/session";
import { enforceRateLimit, clientIp } from "@/lib/rate-limit";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  const cookieHeader = request.headers.get("cookie");
  const userAgent = request.headers.get("user-agent") ?? "";
  const referrer = request.headers.get("referer") ?? "";
  const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

  // Rate-limit per IP. Click farms hammering this endpoint would
  // otherwise inflate attribution counts and rack up Postgres writes.
  // We still redirect on 429 (to "/") so a real browser hitting the
  // limit still lands somewhere instead of seeing a JSON error.
  const limited = await enforceRateLimit("referralClick", `ip:${clientIp(request)}`);
  if (limited) return NextResponse.redirect(new URL("/", request.url));

  const affiliate = await db.query.affiliateProfiles.findFirst({
    where: eq(affiliateProfiles.code, code),
  });

  if (!affiliate || affiliate.status !== "active") {
    return NextResponse.redirect(new URL("/", request.url));
  }

  const rawSessionId = getSessionId(cookieHeader);
  const deviceType = getDeviceType(userAgent);

  // Ensure visitor_sessions row exists before writing FKs that reference it
  const sessionId = rawSessionId
    ? await ensureVisitorSession({
        sessionId: rawSessionId,
        affiliateId: affiliate.id,
        referralCode: code,
        utmSource: request.nextUrl.searchParams.get("utm_source") ?? undefined,
        utmMedium: request.nextUrl.searchParams.get("utm_medium") ?? undefined,
        utmCampaign: request.nextUrl.searchParams.get("utm_campaign") ?? undefined,
        deviceType,
      })
    : undefined;

  await db.insert(attributions).values({
    affiliateId: affiliate.id,
    sessionId,
    ipHash: hashIp(ip),
    userAgent,
    referrer,
    pageUrl: request.nextUrl.href,
  });

  await db.insert(eventLog).values({
    eventName: "referral_click",
    affiliateId: affiliate.id,
    sessionId,
    deviceType,
    utmSource: request.nextUrl.searchParams.get("utm_source") ?? undefined,
    utmMedium: request.nextUrl.searchParams.get("utm_medium") ?? undefined,
    utmCampaign: request.nextUrl.searchParams.get("utm_campaign") ?? undefined,
    metadata: { code },
  });

  captureServerEvent(sessionId ?? affiliate.id, "referral_click", {
    affiliate_id: affiliate.id,
    affiliate_code: code,
    device_type: deviceType,
  });

  const redirectUrl = new URL("/", request.url);
  redirectUrl.searchParams.set("ref", code);
  const response = NextResponse.redirect(redirectUrl);
  response.cookies.set("la_ref", code, {
    httpOnly: true,
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 30,
    path: "/",
  });

  return response;
}

import { db } from "@/lib/db";
import { visitorSessions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

/**
 * Upsert a visitor_sessions row for the given cookie session ID.
 * Call this on first meaningful interaction (ref click, lead start).
 * Returns the session UUID to use as FK.
 */
export async function ensureVisitorSession(opts: {
  sessionId: string;
  affiliateId?: string;
  referralCode?: string;
  utmSource?: string;
  utmMedium?: string;
  utmCampaign?: string;
  deviceType?: string;
  landingPageVariant?: string;
}): Promise<string> {
  // Check if it already exists
  const existing = await db.query.visitorSessions.findFirst({
    where: eq(visitorSessions.id, opts.sessionId),
    columns: { id: true },
  });

  if (existing) {
    // Update lastSeenAt
    await db
      .update(visitorSessions)
      .set({ lastSeenAt: new Date() })
      .where(eq(visitorSessions.id, opts.sessionId));
    return opts.sessionId;
  }

  // Insert new session row using the cookie value as the PK
  await db
    .insert(visitorSessions)
    .values({
      id: opts.sessionId, // use the cookie UUID as the PK
      affiliateId: opts.affiliateId,
      referralCode: opts.referralCode,
      utmSource: opts.utmSource,
      utmMedium: opts.utmMedium,
      utmCampaign: opts.utmCampaign,
      deviceType: opts.deviceType,
    })
    .onConflictDoNothing();

  return opts.sessionId;
}

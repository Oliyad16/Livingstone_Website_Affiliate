import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { affiliateProfiles, eventLog } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

function generateCode(name: string): string {
  const base = name
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "")
    .slice(0, 10);
  const suffix = Math.random().toString(36).slice(2, 6);
  return `${base}-${suffix}`;
}

// POST /api/affiliate/register — called after BetterAuth signup to create affiliate profile
export async function POST(request: NextRequest) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  // Idempotent: don't create duplicate profiles
  const existing = await db.query.affiliateProfiles.findFirst({
    where: eq(affiliateProfiles.userId, session.user.id),
    columns: { id: true },
  });

  if (existing) return NextResponse.json({ ok: true, id: existing.id });

  const code = generateCode(session.user.name ?? session.user.email);

  const [profile] = await db
    .insert(affiliateProfiles)
    .values({
      userId: session.user.id,
      code,
      status: "pending",
    })
    .returning();

  await db.insert(eventLog).values({
    eventName: "affiliate_registered",
    userId: session.user.id,
    affiliateId: profile.id,
    metadata: { code },
  });

  return NextResponse.json({ ok: true, id: profile.id });
}

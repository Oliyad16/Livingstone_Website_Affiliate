import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { leads, eventLog } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { getRefCode, getSessionId } from "@/lib/tracking";
import { captureServerEvent } from "@/lib/posthog";
import { affiliateProfiles } from "@/lib/db/schema";
import { ensureVisitorSession } from "@/lib/session";
import { parseJson, LeadActionSchema } from "@/lib/validation";
import { enforceRateLimit, clientIp } from "@/lib/rate-limit";

function normalizeLeadData(data?: Record<string, unknown>) {
  const known: Record<string, unknown> = {};
  const metadata: Record<string, unknown> = {};

  if (!data) return { known, metadata };

  if (typeof data.businessName === "string") known.businessName = data.businessName.trim();
  if (typeof data.websiteGoal === "string") known.websiteGoal = data.websiteGoal.trim();
  if (typeof data.contactEmail === "string") known.contactEmail = data.contactEmail.trim();
  if (typeof data.contactPhone === "string") known.contactPhone = data.contactPhone.trim();
  if (
    typeof data.planInterest === "string" &&
    ["starter", "growth", "pro"].includes(data.planInterest)
  ) {
    known.planInterest = data.planInterest;
  }

  if (data.metadata && typeof data.metadata === "object" && !Array.isArray(data.metadata)) {
    Object.assign(metadata, data.metadata as Record<string, unknown>);
  }

  for (const [key, value] of Object.entries(data)) {
    if (["businessName", "websiteGoal", "contactEmail", "contactPhone", "planInterest", "metadata"].includes(key)) {
      continue;
    }
    metadata[key] = value;
  }

  return { known, metadata };
}

async function getMergedMetadata(leadId: string, metadata: Record<string, unknown>) {
  if (Object.keys(metadata).length === 0) return undefined;

  const existingLead = await db.query.leads.findFirst({
    where: eq(leads.id, leadId),
    columns: { metadata: true },
  });

  const currentMetadata =
    existingLead?.metadata && typeof existingLead.metadata === "object" && !Array.isArray(existingLead.metadata)
      ? (existingLead.metadata as Record<string, unknown>)
      : {};

  return { ...currentMetadata, ...metadata };
}

// POST /api/leads — create or update a lead
export async function POST(request: NextRequest) {
  const cookieHeader = request.headers.get("cookie");
  const sessionId = getSessionId(cookieHeader) ?? undefined;
  const refCode = getRefCode(cookieHeader) ?? undefined;

  // Rate-limit by visitor session if we have one (prevents one user
  // burning the per-IP budget for everyone behind a NAT), else IP.
  const limited = await enforceRateLimit(
    "leadCapture",
    sessionId ? `s:${sessionId}` : `ip:${clientIp(request)}`
  );
  if (limited) return limited;

  const parsed = await parseJson(request, LeadActionSchema);
  if (!parsed.ok) return parsed.response;
  const body = parsed.data;
  const { action } = body;
  const leadId = "leadId" in body ? body.leadId : undefined;
  const step = "step" in body ? body.step : undefined;
  const data = "data" in body ? body.data : undefined;

  // Look up affiliate from ref code
  let affiliateId: string | undefined;
  if (refCode) {
    const affiliate = await db.query.affiliateProfiles.findFirst({
      where: eq(affiliateProfiles.code, refCode),
    });
    affiliateId = affiliate?.id;
  }

  const { known, metadata } = normalizeLeadData(data);

  if (action === "start") {
    // Ensure visitor_sessions row exists before inserting lead with session FK
    if (sessionId) {
      await ensureVisitorSession({ sessionId, affiliateId });
    }

    const [lead] = await db
      .insert(leads)
      .values({
        sessionId,
        affiliateId,
        currentStep: 1,
        lastCompletedStep: 0,
        ...(Object.keys(known).length ? known : {}),
        ...(Object.keys(metadata).length ? { metadata } : {}),
      })
      .returning();

    await db.insert(eventLog).values({
      eventName: "form_started",
      sessionId,
      affiliateId,
      leadId: lead.id,
      step: 1,
      metadata: { ref_code: refCode },
    });
    captureServerEvent(sessionId ?? "anonymous", "form_started", {
      lead_id: lead.id,
      affiliate_id: affiliateId,
    });

    return NextResponse.json({ leadId: lead.id });
  }

  if (!leadId) return NextResponse.json({ error: "leadId required" }, { status: 400 });

  if (action === "step") {
    const mergedMetadata = await getMergedMetadata(leadId, metadata);

    await db
      .update(leads)
      .set({
        currentStep: (step ?? 1) + 1,
        lastCompletedStep: step ?? 1,
        ...(Object.keys(known).length ? known : {}),
        ...(mergedMetadata ? { metadata: mergedMetadata } : {}),
      })
      .where(eq(leads.id, leadId));

    await db.insert(eventLog).values({
      eventName: "step_completed",
      sessionId,
      affiliateId,
      leadId,
      step,
      metadata: data,
    });
    captureServerEvent(sessionId ?? "anonymous", "step_completed", {
      lead_id: leadId,
      step,
    });

    return NextResponse.json({ ok: true });
  }

  if (action === "submit") {
    const mergedMetadata = await getMergedMetadata(leadId, metadata);

    await db
      .update(leads)
      .set({
        status: "submitted",
        submittedAt: new Date(),
        ...(Object.keys(known).length ? known : {}),
        ...(mergedMetadata ? { metadata: mergedMetadata } : {}),
      })
      .where(eq(leads.id, leadId));

    await db.insert(eventLog).values({
      eventName: "form_submitted",
      sessionId,
      affiliateId,
      leadId,
      metadata: data,
    });
    captureServerEvent(sessionId ?? "anonymous", "form_submitted", {
      lead_id: leadId,
      affiliate_id: affiliateId,
    });

    return NextResponse.json({ ok: true });
  }

  if (action === "abandon") {
    await db
      .update(leads)
      .set({ abandonedAt: new Date() })
      .where(eq(leads.id, leadId));

    await db.insert(eventLog).values({
      eventName: "step_abandoned",
      sessionId,
      affiliateId,
      leadId,
      step,
    });

    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}

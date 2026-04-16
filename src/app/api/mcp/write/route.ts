import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { eventLog } from "@/lib/db/schema";
import { updateAffiliate, approvePayout, triggerPayoutBatch } from "@/lib/mcp/write-tools";
import { parseJson, McpWriteEnvelopeSchema } from "@/lib/validation";
import { enforceRateLimit, clientIp } from "@/lib/rate-limit";

// MCP Write endpoint — requires ADMIN service key (never expose to clients)
// Header: Authorization: Bearer <MCP_WRITE_API_KEY>
function authenticate(request: NextRequest): boolean {
  const expected = process.env.MCP_WRITE_API_KEY;
  if (!expected) return false; // refuse to authenticate when key is unset
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${expected}`;
}

export async function POST(request: NextRequest) {
  if (!authenticate(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Rate-limit per-IP (the API key is shared across all MCP agents,
  // so per-key would be too coarse). 60/min still gives plenty of
  // headroom for batched bulk operations.
  const limited = await enforceRateLimit("mcpWrite", `ip:${clientIp(request)}`);
  if (limited) return limited;

  const parsed = await parseJson(request, McpWriteEnvelopeSchema);
  if (!parsed.ok) return parsed.response;

  // Audit-log every well-formed call. Validation failures are NOT
  // logged here on purpose — they're attacker noise; the 400 response
  // is enough signal for legit clients.
  const { tool, args } = parsed.data;
  await db.insert(eventLog).values({
    eventName: `mcp_write:${tool}`,
    metadata: { args, actor: "mcp_agent" },
  });

  try {
    switch (tool) {
      case "update_affiliate":
        return NextResponse.json({ result: await updateAffiliate(args) });

      case "approve_payout":
        return NextResponse.json({ result: await approvePayout(args) });

      case "trigger_payout_batch":
        return NextResponse.json({ result: await triggerPayoutBatch(args) });
    }
  } catch (err: unknown) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Internal error" },
      { status: 500 }
    );
  }
}

export async function GET() {
  return NextResponse.json({
    name: "livingstone-affiliate-write",
    description: "Admin write tools — requires elevated API key. All actions are audit-logged.",
    tools: [
      {
        name: "update_affiliate",
        description: "Approve, suspend, or update commission rate for an affiliate",
        parameters: {
          affiliateId: { type: "string", required: true },
          status: { type: "string", enum: ["active", "suspended", "pending"], optional: true },
          commissionRateBps: { type: "number", description: "Rate in basis points (1500 = 15%)", optional: true },
        },
      },
      {
        name: "approve_payout",
        description: "Approve a pending payout request",
        parameters: {
          requestId: { type: "string", required: true },
        },
      },
      {
        name: "trigger_payout_batch",
        description: "Initiate Stripe Connect transfers for approved payout requests",
        parameters: {
          requestIds: { type: "array", items: { type: "string" }, required: true },
        },
      },
    ],
  });
}

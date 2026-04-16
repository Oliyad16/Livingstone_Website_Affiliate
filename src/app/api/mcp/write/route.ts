import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { eventLog } from "@/lib/db/schema";
import { updateAffiliate, approvePayout, triggerPayoutBatch } from "@/lib/mcp/write-tools";

// MCP Write endpoint — requires ADMIN service key (never expose to clients)
// Header: Authorization: Bearer <MCP_WRITE_API_KEY>
function authenticate(request: NextRequest): boolean {
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${process.env.MCP_WRITE_API_KEY}`;
}

export async function POST(request: NextRequest) {
  if (!authenticate(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { tool, args = {} } = body as { tool: string; args?: Record<string, unknown> };

  // Log every write action to audit trail
  await db.insert(eventLog).values({
    eventName: `mcp_write:${tool}`,
    metadata: { args, actor: "mcp_agent" },
  });

  try {
    switch (tool) {
      case "update_affiliate":
        return NextResponse.json({
          result: await updateAffiliate(
            args as { affiliateId: string; status?: "active" | "suspended"; commissionRateBps?: number }
          ),
        });

      case "approve_payout":
        return NextResponse.json({
          result: await approvePayout(args as { requestId: string }),
        });

      case "trigger_payout_batch":
        return NextResponse.json({
          result: await triggerPayoutBatch(args as { requestIds: string[] }),
        });

      default:
        return NextResponse.json({ error: `Unknown tool: ${tool}` }, { status: 400 });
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

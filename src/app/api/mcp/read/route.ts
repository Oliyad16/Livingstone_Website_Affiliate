import { NextRequest, NextResponse } from "next/server";
import { listAffiliates, getAffiliateStats, getPayoutStatus, generateReport } from "@/lib/mcp/read-tools";

// MCP Read endpoint — requires admin API key header
// Header: Authorization: Bearer <MCP_READ_API_KEY>
function authenticate(request: NextRequest): boolean {
  const auth = request.headers.get("authorization");
  return auth === `Bearer ${process.env.MCP_READ_API_KEY}`;
}

export async function POST(request: NextRequest) {
  if (!authenticate(request)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { tool, args = {} } = body as { tool: string; args?: Record<string, unknown> };

  try {
    switch (tool) {
      case "list_affiliates":
        return NextResponse.json({ result: await listAffiliates(args as { status?: string }) });

      case "get_affiliate_stats":
        return NextResponse.json({
          result: await getAffiliateStats(
            args as { affiliateId?: string; dateFrom?: string; dateTo?: string }
          ),
        });

      case "get_payout_status":
        return NextResponse.json({ result: await getPayoutStatus() });

      case "generate_report":
        return NextResponse.json({
          result: await generateReport(args as { dateFrom?: string; dateTo?: string }),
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

// MCP manifest — describes available tools for AI agents
export async function GET() {
  return NextResponse.json({
    name: "livingstone-affiliate-read",
    description: "Read-only analytics and reporting tools for the Living Stone Solutions Affiliate Channel",
    tools: [
      {
        name: "list_affiliates",
        description: "List all affiliates with their status, earnings, and click counts",
        parameters: {
          status: { type: "string", enum: ["active", "pending", "suspended"], optional: true },
        },
      },
      {
        name: "get_affiliate_stats",
        description: "Get performance stats (clicks, conversions, commissions) for one or all affiliates",
        parameters: {
          affiliateId: { type: "string", optional: true },
          dateFrom: { type: "string", format: "ISO date", optional: true },
          dateTo: { type: "string", format: "ISO date", optional: true },
        },
      },
      {
        name: "get_payout_status",
        description: "Get pending payout requests and recent batch status",
        parameters: {},
      },
      {
        name: "generate_report",
        description: "Generate a summary analytics report over a date range",
        parameters: {
          dateFrom: { type: "string", format: "ISO date", optional: true },
          dateTo: { type: "string", format: "ISO date", optional: true },
        },
      },
    ],
  });
}

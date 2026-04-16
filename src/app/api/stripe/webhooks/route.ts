import { NextRequest, NextResponse } from "next/server";
import { stripe } from "@/lib/stripe";
import { db } from "@/lib/db";
import {
  clients,
  subscriptions,
  subscriptionInvoices,
  commissionLedger,
  eventLog,
} from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { resolveCommission } from "@/lib/commission";
import { captureServerEvent } from "@/lib/posthog";
import { logger } from "@/lib/observability/logger";
import type Stripe from "stripe";

const log = logger.child({ scope: "stripe-webhook" });

// Disable body parsing — we need the raw body for Stripe signature verification
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const body = await request.text();
  const sig = request.headers.get("stripe-signature")!;

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!);
  } catch {
    return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
  }

  switch (event.type) {
    case "customer.subscription.created": {
      const sub = event.data.object as Stripe.Subscription;
      await handleSubscriptionCreated(sub);
      break;
    }
    case "invoice.paid": {
      const invoice = event.data.object as Stripe.Invoice;
      await handleInvoicePaid(invoice);
      break;
    }
    case "customer.subscription.deleted": {
      const sub = event.data.object as Stripe.Subscription;
      await db
        .update(subscriptions)
        .set({ status: "canceled", canceledAt: new Date() })
        .where(eq(subscriptions.stripeSubscriptionId, sub.id));
      break;
    }
  }

  return NextResponse.json({ received: true });
}

type Plan = "starter" | "growth" | "pro";

const PLAN_PRICE_IDS: Record<string, Plan> = {
  [process.env.STRIPE_PRICE_STARTER ?? ""]: "starter",
  [process.env.STRIPE_PRICE_GROWTH ?? ""]: "growth",
  [process.env.STRIPE_PRICE_PRO ?? ""]: "pro",
};

function resolvePlan(price?: Stripe.Price | null): Plan | undefined {
  if (!price) return undefined;
  // 1. Try nickname
  const byNickname = price.nickname?.toLowerCase();
  if (byNickname === "starter" || byNickname === "growth" || byNickname === "pro") {
    return byNickname;
  }
  // 2. Try metadata.plan
  const byMeta = (price.metadata?.plan ?? "").toLowerCase();
  if (byMeta === "starter" || byMeta === "growth" || byMeta === "pro") {
    return byMeta as Plan;
  }
  // 3. Fall back to price ID lookup
  return PLAN_PRICE_IDS[price.id];
}

async function handleSubscriptionCreated(sub: Stripe.Subscription) {
  const client = await db.query.clients.findFirst({
    where: eq(clients.stripeCustomerId, sub.customer as string),
  });
  if (!client) return;

  const planItem = sub.items.data[0];
  const planNickname = resolvePlan(planItem?.price);
  if (!planNickname) {
    log.warn(
      {
        subscriptionId: sub.id,
        priceId: planItem?.price?.id,
        nickname: planItem?.price?.nickname,
      },
      "could not resolve plan for subscription"
    );
    await db.insert(eventLog).values({
      eventName: "subscription_created",
      clientId: client.id,
      metadata: {
        stripe_subscription_id: sub.id,
        warning: "unrecognized_plan",
        price_id: planItem?.price?.id,
        nickname: planItem?.price?.nickname,
      },
    });
    return;
  }

  await db.insert(subscriptions).values({
    clientId: client.id,
    stripeSubscriptionId: sub.id,
    stripeCustomerId: sub.customer as string,
    plan: planNickname,
    status: "active",
    startedAt: new Date(sub.created * 1000),
  });

  await db.insert(eventLog).values({
    eventName: "subscription_created",
    clientId: client.id,
    affiliateId: client.attributedToAffiliateId ?? undefined,
    metadata: { stripe_subscription_id: sub.id, plan: planNickname },
  });

  captureServerEvent(client.id, "subscription_created", { plan: planNickname });
}

async function handleInvoicePaid(stripeInvoice: Stripe.Invoice) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rawSub = (stripeInvoice as any).subscription;
  const subscriptionId: string | undefined =
    typeof rawSub === "string" ? rawSub : rawSub?.id;
  if (!subscriptionId) return;

  const sub = await db.query.subscriptions.findFirst({
    where: eq(subscriptions.stripeSubscriptionId, subscriptionId),
    with: { clientId: true } as never, // use raw query below
  });

  if (!sub) return;

  // Insert subscription invoice record
  const [invoice] = await db
    .insert(subscriptionInvoices)
    .values({
      subscriptionId: sub.id,
      stripeInvoiceId: stripeInvoice.id,
      amountCents: stripeInvoice.amount_paid,
      status: "paid",
      periodStart: stripeInvoice.period_start
        ? new Date(stripeInvoice.period_start * 1000)
        : undefined,
      periodEnd: stripeInvoice.period_end
        ? new Date(stripeInvoice.period_end * 1000)
        : undefined,
      paidAt: new Date(),
    })
    .onConflictDoNothing()
    .returning();

  if (!invoice) return; // already processed (idempotent)

  // Look up client and their affiliate attribution
  const client = await db.query.clients.findFirst({
    where: eq(clients.id, sub.clientId),
  });
  if (!client?.attributedToAffiliateId) return;

  const affiliateId = client.attributedToAffiliateId;

  // Determine if this is first sale or recurring
  const previousInvoiceCount = await db.$count(
    subscriptionInvoices,
    eq(subscriptionInvoices.subscriptionId, sub.id)
  );
  const type = previousInvoiceCount <= 1 ? "first_sale" : "recurring";

  // Resolve commission
  const { amountCents, ruleId } = await resolveCommission(
    affiliateId,
    sub.plan,
    stripeInvoice.amount_paid
  );

  // Insert commission ledger row (append-only)
  await db.insert(commissionLedger).values({
    affiliateId,
    subscriptionInvoiceId: invoice.id,
    ruleId: ruleId ?? undefined,
    amountCents,
    type,
    status: "pending",
  });

  // Log events
  await db.insert(eventLog).values([
    {
      eventName: "invoice_paid",
      clientId: client.id,
      affiliateId,
      metadata: {
        stripe_invoice_id: stripeInvoice.id,
        amount_cents: stripeInvoice.amount_paid,
      },
    },
    {
      eventName: "commission_created",
      affiliateId,
      clientId: client.id,
      metadata: { amount_cents: amountCents, type, rule_id: ruleId },
    },
  ]);

  captureServerEvent(affiliateId, "commission_created", {
    amount_cents: amountCents,
    type,
    plan: sub.plan,
  });
}

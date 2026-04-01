"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ConnectStripeButton() {
  const [loading, setLoading] = useState(false);

  const connect = async () => {
    setLoading(true);
    const res = await fetch("/api/stripe/connect/onboard", { method: "POST" });
    const { url } = await res.json();
    if (url) window.location.href = url;
    else setLoading(false);
  };

  return (
    <Button
      onClick={connect}
      disabled={loading}
      className="bg-violet-600 hover:bg-violet-700 text-white"
    >
      {loading ? "Redirecting..." : "Connect Stripe account"}
    </Button>
  );
}

export function RequestPayoutButton({
  affiliateId,
  amountCents,
  disabled,
}: {
  affiliateId: string;
  amountCents: number;
  disabled: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  const request = async () => {
    setLoading(true);
    await fetch("/api/payouts/request", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ affiliateId, amountCents }),
    });
    setDone(true);
    setLoading(false);
  };

  if (done) {
    return (
      <p className="text-sm text-green-700 font-medium">
        Payout request submitted! We&apos;ll process it within 2 business days.
      </p>
    );
  }

  return (
    <Button
      onClick={request}
      disabled={disabled || loading}
      className="bg-violet-600 hover:bg-violet-700 text-white"
    >
      {loading ? "Requesting..." : "Request payout"}
    </Button>
  );
}

"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function AffiliateActions({
  affiliateId,
  currentStatus,
}: {
  affiliateId: string;
  currentStatus: string;
}) {
  const [status, setStatus] = useState(currentStatus);
  const [loading, setLoading] = useState(false);

  const update = async (newStatus: string) => {
    setLoading(true);
    await fetch("/api/admin/affiliates/update", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ affiliateId, status: newStatus }),
    });
    setStatus(newStatus);
    setLoading(false);
  };

  return (
    <div className="flex gap-2">
      {status === "pending" && (
        <Button
          size="sm"
          variant="outline"
          className="text-green-700 border-green-300 hover:bg-green-50 text-xs"
          onClick={() => update("active")}
          disabled={loading}
        >
          Approve
        </Button>
      )}
      {status === "active" && (
        <Button
          size="sm"
          variant="outline"
          className="text-red-600 border-red-200 hover:bg-red-50 text-xs"
          onClick={() => update("suspended")}
          disabled={loading}
        >
          Suspend
        </Button>
      )}
      {status === "suspended" && (
        <Button
          size="sm"
          variant="outline"
          className="text-green-700 border-green-300 hover:bg-green-50 text-xs"
          onClick={() => update("active")}
          disabled={loading}
        >
          Reinstate
        </Button>
      )}
    </div>
  );
}

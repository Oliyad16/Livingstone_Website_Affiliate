"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function PayoutBatchPanel({ requestIds }: { requestIds: string[] }) {
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<string | null>(null);

  const runBatch = async () => {
    setLoading(true);
    const res = await fetch("/api/admin/payouts/batch", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ requestIds }),
    });
    const data = await res.json();
    const succeeded = data.results?.filter((r: { success?: boolean }) => r.success).length ?? 0;
    const failed = data.results?.filter((r: { error?: string }) => r.error).length ?? 0;
    setResult(`Batch complete: ${succeeded} succeeded, ${failed} failed.`);
    setLoading(false);
  };

  if (result) {
    return <p className="text-sm text-green-700 font-medium p-2">{result}</p>;
  }

  return (
    <Button
      onClick={runBatch}
      disabled={loading}
      className="bg-violet-600 hover:bg-violet-700 text-white"
    >
      {loading ? "Processing payouts..." : `Process all ${requestIds.length} payout requests`}
    </Button>
  );
}

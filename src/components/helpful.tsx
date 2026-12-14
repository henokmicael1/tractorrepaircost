"use client";

import { useState } from "react";

export function Helpful({ page, repair = "", brand = "" }: { page: string; repair?: string; brand?: string }) {
  const [sent, setSent] = useState<"yes" | "no" | null>(null);
  async function choose(answer: "yes" | "no") {
    setSent(answer);
    await fetch("/api/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "feedback", page, answer, repair, brand }),
    });
  }
  if (sent) return <p className="mt-6 text-[14px] text-n-600">Thanks. That helps.</p>;
  return (
    <div className="mt-6 flex flex-wrap items-center gap-2 text-[14px] text-n-600">
      <span>Was this helpful?</span>
      <button type="button" className="inline-flex h-11 items-center rounded-[4px] border border-n-300 px-3 font-semibold text-n-900" onClick={() => void choose("yes")}>Yes</button>
      <button type="button" className="inline-flex h-11 items-center rounded-[4px] border border-n-300 px-3 font-semibold text-n-900" onClick={() => void choose("no")}>No</button>
    </div>
  );
}

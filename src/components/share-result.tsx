"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";

export function ShareResult({ title, text }: { title: string; text: string }) {
  const [note, setNote] = useState("");
  async function share() {
    const url = window.location.href;
    const payload = { title, text, url };
    if (typeof navigator.share === "function") {
      try {
        await navigator.share(payload);
        setNote("Shared.");
        return;
      } catch {
        // The owner cancelled, or this browser refused the sheet. Copy the link instead.
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      setNote("Link copied.");
    } catch {
      setNote(url);
    }
  }
  return (
    <div className="mt-4">
      <Button type="button" variant="secondary" className="h-12 w-full sm:w-auto" onClick={() => void share()}>
        Save or share this result
      </Button>
      {note ? <p className="mt-2 text-[14px] text-n-600" role="status">{note}</p> : null}
    </div>
  );
}

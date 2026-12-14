"use client";

import { useState } from "react";

export function CopyList({ lines }: { lines: string[] }) {
  const [note, setNote] = useState("");
  return (
    <p className="mt-3">
      <button
        type="button"
        className="inline-flex h-11 items-center text-[14px] font-semibold text-brand-700 underline"
        onClick={() => {
          void navigator.clipboard.writeText(lines.map((line) => `- ${line}`).join("\n")).then(() => setNote("List copied.")).catch(() => setNote("Copy failed."));
        }}
      >
        Copy list
      </button>
      {note ? <span className="ml-2 text-[14px] text-n-600" role="status">{note}</span> : null}
    </p>
  );
}

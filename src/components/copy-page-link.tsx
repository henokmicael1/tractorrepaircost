"use client";

export function CopyPageLink({ repair, brand }: { repair: string; brand?: string }) {
  return (
    <button
      type="button"
      className="mt-3 inline-flex min-h-12 items-center text-[16px] font-semibold text-field"
      onClick={() => {
        const url = window.location.href;
        void navigator.clipboard?.writeText(url);
        void fetch("/api/events", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ name: "share", repair, brand: brand ?? "" }),
        });
      }}
    >
      Copy link
    </button>
  );
}

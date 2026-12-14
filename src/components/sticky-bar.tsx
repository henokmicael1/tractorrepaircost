"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

export function StickyBar({ href, label, secondaryHref }: { href: string; label: string; secondaryHref: string }) {
  const [hidden, setHidden] = useState(false);
  useEffect(() => {
    function onFocus(event: FocusEvent) {
      const target = event.target;
      setHidden(target instanceof HTMLInputElement || target instanceof HTMLSelectElement || target instanceof HTMLTextAreaElement);
    }
    document.addEventListener("focusin", onFocus);
    return () => document.removeEventListener("focusin", onFocus);
  }, []);
  if (hidden) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-card px-4 py-3 pb-[max(12px,env(safe-area-inset-bottom))] shadow-card min-[1100px]:hidden">
      <Link href={href} className="flex min-h-[52px] items-center justify-center rounded-[12px] bg-rust text-[18px] font-semibold text-white no-underline">
        {label}
      </Link>
      <Link href={secondaryHref} className="mt-2 flex min-h-12 items-center justify-center text-[16px] font-semibold text-field underline">
        Add what you paid
      </Link>
    </div>
  );
}

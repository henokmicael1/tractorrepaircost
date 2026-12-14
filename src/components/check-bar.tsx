"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

/** One primary action after the summary leaves the screen. Hidden on desktop. */
export function CheckBar({ href, watch }: { href: string; watch: string }) {
  const [show, setShow] = useState(false);
  useEffect(() => {
    const node = document.getElementById(watch);
    if (!node) return;
    const observer = new IntersectionObserver(([entry]) => setShow(!entry?.isIntersecting), { threshold: 0 });
    observer.observe(node);
    return () => observer.disconnect();
  }, [watch]);
  if (!show) return null;
  return (
    <div className="fixed inset-x-0 bottom-0 z-20 border-t border-n-200 bg-white p-2 min-[1100px]:hidden">
      <Link href={href} className="flex h-12 items-center justify-center bg-brand-700 text-[15px] font-semibold text-white no-underline">Check my quote</Link>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { DuotonePhoto } from "@/components/duotone-photo";
import { recordEvent } from "@/lib/events";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false, follow: false },
};

export default async function NotFound() {
  const incoming = await headers();
  const path = (incoming.get("x-trc-path") ?? "").slice(0, 120);
  await recordEvent({ name: "not_found", query: path });
  return (
    <div className="shell mx-auto max-w-[560px] text-center">
      <DuotonePhoto name="field" width={1600} height={500} alt="" className="mx-auto h-40 w-full rounded-[8px] object-cover" />
      <h1 className="mt-6 font-display text-[28px] leading-[34px] font-extrabold text-ink">We couldn’t find that page</h1>
      <p className="mt-3 text-[16px] leading-6">Try a repair, or check a quote.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-2">
        <Link className="inline-flex h-12 items-center rounded-[4px] border border-n-300 px-4 font-semibold no-underline" href="/repairs">Repairs</Link>
        <Link className="inline-flex h-12 items-center rounded-[4px] border border-n-300 px-4 font-semibold no-underline" href="/brands">Brands</Link>
        <Link className="inline-flex h-12 items-center bg-brand-700 px-4 font-semibold text-white no-underline" href="/check">Check a quote</Link>
      </div>
    </div>
  );
}

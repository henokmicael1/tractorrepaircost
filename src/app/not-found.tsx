import Link from "next/link";
import { headers } from "next/headers";
import { recordEvent } from "@/lib/events";

export default async function NotFound() {
  const incoming = await headers();
  const path = (incoming.get("x-trc-path") ?? "").slice(0, 120);
  await recordEvent({ name: "not_found", query: path });
  return (
    <div className="shell max-w-prose">
      <h1 className="font-display text-[32px] font-bold leading-[38px]">We couldn’t find that page</h1>
      <p className="mt-3 text-[18px] leading-7">Try a repair, or check a quote.</p>
      <ul className="mt-6 space-y-2 text-[18px]">
        <li><Link className="text-field underline" href="/">Home</Link></li>
        <li><Link className="text-field underline" href="/repairs">Repairs</Link></li>
        <li><Link className="text-field underline" href="/check">Check a quote</Link></li>
      </ul>
    </div>
  );
}

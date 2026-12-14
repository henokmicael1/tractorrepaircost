import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config";

export const metadata: Metadata = {
  title: { absolute: `About ${site.name}` },
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <article className="max-w-prose space-y-4 text-[18px] leading-7">
      <h1 className="font-display text-[32px] font-bold leading-[38px]">About {site.name}</h1>
      <p>Owners often get a shop quote with nothing to compare it to. This site shows prices other owners reported, each with a source, so you can see the usual range before you decide.</p>
      <p>Henok runs {site.name}. It is not a shop, and the numbers here are not a quote for your tractor.</p>
      <p>Email <a className="text-field underline" href="mailto:privacy@tractorrepaircost.com">privacy@tractorrepaircost.com</a>.</p>
      <Link href="/add" className="inline-flex min-h-[52px] items-center rounded-[12px] bg-rust px-5 text-[18px] font-semibold text-white no-underline">Add your price</Link>
    </article>
  );
}

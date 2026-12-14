import type { Metadata } from "next";
import Link from "next/link";
import { ProseToc } from "@/components/prose-toc";
import { site } from "@/config";

export const metadata: Metadata = {
  title: { absolute: `About ${site.name}: a free tractor repair price site` },
  description: "TractorRepairCost is a free, independent site that collects real tractor repair prices from owners and public forums, each linked to its source.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <div className="shell lg:grid lg:grid-cols-[200px_minmax(0,68ch)] lg:items-start lg:gap-10">
      <ProseToc items={[{ href: "#what", label: "What this is" }, { href: "#credits", label: "Photo credits" }]} />
      <article className="max-w-[68ch] space-y-4 text-[18px] leading-7">
      <h1 className="font-display text-[32px] font-bold leading-[38px] text-ink">About {site.name}</h1>
      <section id="what">
      <p>Owners often get a shop quote with nothing to compare it to. This site shows prices other owners reported, each with a source, so you can see the usual range before you decide.</p>
      <p className="mt-4">Henok runs {site.name}. It is not a shop, and the numbers here are not a quote for your tractor.</p>
      <p className="mt-4">Email <a className="text-brand-700 underline" href="mailto:privacy@tractorrepaircost.com">privacy@tractorrepaircost.com</a>.</p>
      </section>
      <h2 id="credits" className="font-display text-[22px] font-bold text-ink">Photo credits</h2>
      <p>Shop photograph by ThisisEngineering on Unsplash. Field photograph by Matthias Meyer on Unsplash. Both are used under the Unsplash License and shown in our ink-to-teal duotone. No tractor maker’s name or colors are in the pictures.</p>
      <Link href="/add" className="inline-flex h-12 items-center bg-brand-700 px-5 text-[15px] font-semibold text-white no-underline">Add your price</Link>
      </article>
    </div>
  );
}

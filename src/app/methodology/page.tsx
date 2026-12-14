import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config";
import { ProseToc } from "@/components/prose-toc";
import { Badge } from "@/components/ui/badge";
import { prepared } from "@/lib/prepared";

export const metadata: Metadata = {
  title: { absolute: `How we get and check tractor repair prices | ${site.name}` },
  description: "How TractorRepairCost collects tractor repair prices from public forums and owners, checks each one against its source, and works out the median and typical range.",
  alternates: { canonical: "/methodology" },
};

export default function MethodologyPage() {
  const facts = prepared.facts;
  const whole = facts.wholeJob;
  return (
    <div className="shell lg:grid lg:grid-cols-[200px_minmax(0,68ch)] lg:items-start lg:gap-10">
      <ProseToc items={[{ href: "#sources", label: "Where prices come from" }, { href: "#check", label: "How we check" }, { href: "#labels", label: "Labels" }, { href: "#typical", label: "Typical" }, { href: "#left-out", label: "What we leave out" }, { href: "#limits", label: "Limits" }, { href: "#money", label: "How we make money" }, { href: "#fix", label: "Fix a price" }]} />
      <article className="max-w-[68ch] space-y-8 text-[18px] leading-7">
      <h1 className="font-display text-[32px] font-bold leading-[38px] text-ink">How we get and check prices</h1>
      <section id="sources">
        <h2 className="font-display text-[24px] font-semibold">Where prices come from</h2>
        <p className="mt-2">Public forum posts, including TractorByNet, Orange Tractor Talks, Yesterday’s Tractors and others, plus prices owners add here. We store the price and a link. We don’t copy posts.</p>
      </section>
      <section id="check">
        <h2 className="font-display text-[24px] font-semibold">How we check each price</h2>
        <p className="mt-2">Every forum price was read by a person. We removed other equipment, joke or made-up numbers, secondhand stories, and prices we couldn’t tie to a repair. The site now shows {facts.priceLabel} across {facts.repairs} repairs, including {whole} whole-job prices.</p>
      </section>
      <section id="labels">
        <h2 className="font-display text-[24px] font-semibold">What the labels mean</h2>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Forum post: a price from a public thread, with a link.</li>
          <li>Owner submitted: a price someone added here.</li>
          <li>Verified invoice: that owner also sent a photo, which a person checked.</li>
          <li className="flex items-center gap-2"><Badge tone="paid">Paid</Badge> money that changed hands.</li>
          <li className="flex items-center gap-2"><Badge tone="quoted">Quoted</Badge> a price a shop gave, not yet paid.</li>
        </ul>
      </section>
      <section id="typical">
        <h2 className="font-display text-[24px] font-semibold">How we calculate typical</h2>
        <p className="mt-2">Typical is the middle whole-job price. With 10 or more prices, the usual range is the middle half. With 5 to 9, we call it an early estimate and show the lowest and highest. Under 5, we do not call any number typical.</p>
      </section>
      <section id="left-out">
        <h2 className="font-display text-[24px] font-semibold">What we leave out</h2>
        <p className="mt-2">Parts-only and labor-only prices are listed on their own. Do-it-yourself jobs are not in the typical price. Older prices stay, with their date, because prices rise.</p>
      </section>
      <section id="limits">
        <h2 className="font-display text-[24px] font-semibold">Limits</h2>
        <p className="mt-2">Prices vary with tractor size, parts, and region. Small samples are only a rough idea. We are not a shop, and this is not a quote or a promise.</p>
      </section>
      <section id="money">
        <h2 className="font-display text-[24px] font-semibold">How we make money</h2>
        <p className="mt-2">Today: nothing. Later we may earn a commission when you buy parts through our links, or show ads. Shops can’t pay to change prices.</p>
      </section>
      <section id="fix">
        <h2 className="font-display text-[24px] font-semibold">Fix a price</h2>
        <p className="mt-2"><a className="text-field underline" href="mailto:privacy@tractorrepaircost.com">Email us</a> if a price looks wrong.</p>
      </section>
      <p><Link className="text-brand-700 underline" href="/repairs">See a price page</Link></p>
      </article>
    </div>
  );
}

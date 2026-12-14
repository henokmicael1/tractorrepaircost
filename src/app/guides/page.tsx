import type { Metadata } from "next";
import Link from "next/link";
import { site, siteOrigin } from "@/config";
import { LandingHero } from "@/components/landing-hero";
import { guides } from "../../../content/guides";
import { byRepair } from "@/lib/assemble";
import { getAllPrices } from "@/lib/catalog";
import { money } from "@/lib/format";
import { seoStats, socialImages } from "@/lib/seo";

const title = "Tractor Repair Guides: Costs, Signs and What to Ask";
const description = "Plain-English guides to the most common tractor repairs: what owners paid, how to spot the problem, and what to ask the shop. Every number links to a source.";

export const metadata: Metadata = {
  title: { absolute: title },
  description,
  alternates: { canonical: "/guides" },
  openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: `${siteOrigin}/guides` },
  twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
};

export default async function GuidesPage() {
  const all = await getAllPrices();
  const items = guides.map((guide) => ({ guide, stats: seoStats(byRepair(all, guide.slug)) }));
  const most = [...items].sort((x, y) => y.stats.count - x.stats.count)[0];
  return (
    <div className="pb-16">
      <LandingHero
        crumbs={[{ href: "/", label: "Home" }, { label: "Guides" }]}
        crumbExtra={[{ "@context": "https://schema.org", "@type": "ItemList", name: "Tractor repair guides", itemListElement: items.map(({ guide }, index) => ({ "@type": "ListItem", position: index + 1, name: guide.heading + " cost guide", url: siteOrigin + "/guides/" + guide.slug })) }]}
        eyebrow="Plain-English guides"
        title="Tractor repair guides"
        answer={items.length + " short guides to the repairs owners ask about most."}
        sub="Each one explains the job in plain words, shows what owners paid with links to the posts, and lists what to ask the shop."
        chips={most ? [{ href: "/guides/" + most.guide.slug, label: "Most read: " + most.guide.heading.replace(/^Tractor /, ""), strong: true }, { href: "/repairs", label: "All repair prices" }] : []}
      />
      <div className="shell after-hero">
      <ul className="grid gap-3 min-[800px]:grid-cols-2">
        {items.map(({ guide, stats }) => (
          <li key={guide.slug}>
            <Link href={"/guides/" + guide.slug} className="flex h-full flex-col rounded-[6px] border border-n-200 p-4 text-n-900 no-underline hover:border-brand-600 hover:bg-brand-50">
              <span className="block font-display text-[20px] font-bold">{guide.heading} cost guide</span>
              <span className="mt-1 block text-[16px] leading-6 text-n-700">{guide.summary}</span>
              <span className="mt-auto block pt-2 text-[15px] font-semibold text-n-900">{stats.count >= 5 ? "Most owners pay about " + money(stats.median) : stats.count + " prices so far"} <span className="font-normal text-n-600">· {stats.count} prices, {money(stats.low)} to {money(stats.high)}</span></span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6"><Link className="font-semibold text-brand-700 underline" href="/repairs">Browse all repair prices</Link> · <Link className="font-semibold text-brand-700 underline" href="/data">Download the data</Link></p>
      </div>
    </div>
  );
}

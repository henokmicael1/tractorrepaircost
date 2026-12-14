import type { Metadata } from "next";
import Link from "next/link";
import { site, siteOrigin } from "@/config";
import { Breadcrumbs } from "@/components/breadcrumbs";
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
  return (
    <div className="shell pb-16">
      <Breadcrumbs
        crumbs={[{ href: "/", label: "Home" }, { label: "Guides" }]}
        extra={[{ "@context": "https://schema.org", "@type": "ItemList", name: "Tractor repair guides", itemListElement: items.map(({ guide }, index) => ({ "@type": "ListItem", position: index + 1, name: `${guide.heading} cost guide`, url: `${siteOrigin}/guides/${guide.slug}` })) }]}
      />
      <h1 className="mt-2 font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px] min-[640px]:leading-[42px]">Tractor repair guides</h1>
      <p className="mt-2 max-w-[68ch] text-[18px] leading-7">Short guides to the repairs owners ask about most. Each one explains the job in plain words, shows what owners paid with links to the posts, and lists what to ask the shop.</p>
      <ul className="mt-6 divide-y divide-n-200 border-y border-n-200">
        {items.map(({ guide, stats }) => (
          <li key={guide.slug}>
            <Link href={`/guides/${guide.slug}`} className="block py-4 text-n-900 no-underline">
              <span className="block font-display text-[20px] font-bold">{guide.heading} cost guide</span>
              <span className="mt-1 block text-[16px] leading-6">{guide.summary}</span>
              <span className="mt-1 block text-[14px] text-n-600">{stats.count} prices · median {money(stats.median)} · {money(stats.low)} to {money(stats.high)}</span>
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-6"><Link className="font-semibold text-brand-700 underline" href="/repairs">Browse all repair prices</Link> · <Link className="font-semibold text-brand-700 underline" href="/data">Download the data</Link></p>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { site, siteOrigin } from "@/config";
import { pricesWord } from "@/lib/format";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { prepared } from "@/lib/prepared";
import { socialImages } from "@/lib/seo";

const brandsTitle = `Tractor Brands: Repair Costs for ${prepared.brands.slice(0, 3).map((brand) => brand.name).join(", ")} and More | ${site.name}`;
const brandsDescription = `Real repair prices for ${prepared.brands.length} tractor brands, including ${prepared.brands.slice(0, 4).map((brand) => brand.name).join(", ")}. Pick a brand to see what owners paid, each price with a source link.`;

export const metadata: Metadata = {
  title: { absolute: brandsTitle },
  description: brandsDescription.length <= 160 ? brandsDescription : `Real repair prices for ${prepared.brands.length} tractor brands. Pick a brand to see what owners paid, each price with a source link.`,
  alternates: { canonical: "/brands" },
  openGraph: { type: "website", siteName: site.name, images: socialImages, title: brandsTitle, url: `${siteOrigin}/brands` },
  twitter: { card: "summary_large_image", images: ["/og.png"], title: brandsTitle },
};

export default function BrandsPage() {
  const brands = prepared.brands;
  return (
    <div className="shell">
      <Breadcrumbs
        crumbs={[{ href: "/", label: "Home" }, { label: "Brands" }]}
        extra={[{ "@context": "https://schema.org", "@type": "ItemList", name: "Tractor brands", itemListElement: brands.map((brand, index) => ({ "@type": "ListItem", position: index + 1, name: `${brand.name} tractor repair costs`, url: `${siteOrigin}/${brand.slug}` })) }]}
      />
      <h1 className="font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px]">Tractor Brands</h1>
      <p className="mt-2 max-w-[70ch] text-[16px] leading-6">Pick a brand to see what owners paid for its repairs. Every price links to the post or source it came from.</p>
      <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {brands.map((brand) => (
          <li key={brand.slug}>
            <Link href={`/${brand.slug}`} className="flex h-12 items-center justify-between rounded-[4px] border border-n-200 bg-white px-3 text-[16px] font-semibold text-n-900 no-underline hover:bg-brand-50">
              <span>{brand.name}</span>
              <span className="text-[14px] text-n-600">{pricesWord(brand.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

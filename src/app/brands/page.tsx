import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config";
import { brandContent } from "../../../content/brands";
import { prices } from "@/lib/assemble";
import { headlinePrices } from "@/lib/stats";

export const metadata: Metadata = {
  title: { absolute: `Tractor brands | ${site.name}` },
  alternates: { canonical: "/brands" },
};

export default async function BrandsPage() {
  const all = await prices();
  const brands = brandContent.map((brand) => ({
    ...brand,
    count: headlinePrices(all.filter((price) => price.brandSlug === brand.slug)).rows.length,
  }));
  return (
    <div>
      <h1 className="font-serif text-[32px] font-bold leading-[38px]">Brands</h1>
      <ul className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {brands.map((brand) => (
          <li key={brand.slug}>
            <Link href={`/${brand.slug}`} className="block min-h-[88px] border border-line bg-card p-4 text-ink no-underline">
              <span className="block text-[20px] font-semibold">{brand.name}</span>
              <span className="mt-1 block text-[16px] text-muted">{brand.count} prices</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

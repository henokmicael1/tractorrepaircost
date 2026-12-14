import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config";
import { brandContent } from "../../../content/brands";
import { prices } from "@/lib/assemble";
import { pricesWord } from "@/lib/format";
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
    <div className="shell">
      <h1 className="font-display text-[28px] leading-[34px] font-extrabold min-[640px]:text-[36px]">Brands</h1>
      <ul className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {brands.map((brand) => (
          <li key={brand.slug}>
            <Link href={`/${brand.slug}`} className="flex h-12 items-center justify-between rounded-[4px] border border-n-200 bg-n-100 px-3 text-n-900 no-underline">
              <span className="font-display font-extrabold tracking-[0.04em] uppercase">{brand.name}</span>
              <span className="text-[14px] text-n-600">{pricesWord(brand.count)}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

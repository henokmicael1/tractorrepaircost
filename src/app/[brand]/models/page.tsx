import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { HeroListCard, LandingHero, StatsStrip, TableKey } from "@/components/landing-hero";
import { brandContentBySlug } from "../../../../content/brands";
import { money, pricesWord } from "@/lib/format";
import { getAllPrices } from "@/lib/catalog";
import { brandModels, yearSpan, type ModelSummary } from "@/lib/models";
import { fitDescription, socialImages, TITLE_TARGET } from "@/lib/seo";
import { MODEL_MIN_WHOLE_JOB } from "@/lib/slugs";

function span(item: ModelSummary): string {
  return item.low === item.high ? money(item.low) : money(item.low) + "–" + money(item.high);
}

async function load(brand: string) {
  if (brand === "unknown") return null;
  const all = await getAllPrices();
  const name = brandContentBySlug(brand)?.name ?? all.find((price) => price.brandSlug === brand)?.brand;
  if (!name) return null;
  const models = brandModels(all, brand);
  return models.length ? { name, models } : null;
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const { brand } = await params;
  const data = await load(brand);
  if (!data) return { title: "Page not found", robots: { index: false, follow: true } };
  const { name, models } = data;
  const options = [name + " Tractor Repair Costs by Model (" + models.length + (models.length === 1 ? " Model)" : " Models)"), name + " Repair Costs by Model (" + models.length + (models.length === 1 ? " Model)" : " Models)"), name + " Repair Costs by Model"];
  const title = options.find((option) => option.length <= TITLE_TARGET) ?? options[options.length - 1] ?? name;
  const description = fitDescription(
    "Real repair prices for " + models.length + " " + name + (models.length === 1 ? " model. " : " models. "),
    models.slice(0, 5).map((_, index, list) => list.slice(0, index + 1).map((item) => item.model + " " + span(item)).join(", ") + ". "),
    "Each price links to its source.",
  );
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: "/" + brand + "/models" },
    robots: { index: true, follow: true },
    openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: siteOrigin + "/" + brand + "/models" },
    twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
  };
}

export default async function BrandModelsPage({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  const data = await load(brand);
  if (!data) notFound();
  const { name, models } = data;
  const top = models[0] as ModelSummary;
  const whole = models.reduce((sum, item) => sum + item.whole, 0);
  const years = yearSpan(Math.min(...models.map((item) => item.yearMin ?? 9999)), Math.max(...models.map((item) => item.yearMax ?? 0)));
  const crumbs = [{ href: "/", label: "Home" }, { href: "/" + brand, label: name }, { label: "Models" }];
  const itemList = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: name + " tractor repair costs by model",
    itemListElement: models.map((item, index) => ({ "@type": "ListItem", position: index + 1, name: name + " " + item.model + " repair costs", url: siteOrigin + item.href })),
  };
  return (
    <div>
      <LandingHero
        crumbs={crumbs}
        crumbExtra={[itemList]}
        eyebrow={name + " · prices by model"}
        title={name + " Repair Costs by Model"}
        answer={models.length === 1 ? "1 " + name + " model has enough prices for its own page." : models.length + " " + name + " models have enough prices for their own page."}
        sub={"The " + name + " " + top.model + " has the most, with " + pricesWord(top.whole) + " for whole jobs. A model gets a page once it has " + MODEL_MIN_WHOLE_JOB + " whole-job prices; every other price is still on the " + name + " repair pages."}
        chips={[{ href: "/check?brand=" + brand, label: "Check my quote", strong: true }, { href: "/" + brand, label: "All " + name + " repairs" }, { href: "/add?brand=" + brand, label: "Add what you paid" }]}
        aside={<HeroListCard title="Models with the most prices" rows={models.slice(0, 6).map((item) => ({ href: item.href, label: name + " " + item.model, note: pricesWord(item.whole) + " for whole jobs", value: span(item) }))} footer="Range is lowest to highest whole-job price across all repairs for that model." />}
      />
      <StatsStrip items={[
        { value: String(models.length), label: "Models with a page" },
        { value: String(whole), label: "Whole-job prices" },
        { value: years ?? "-", label: "Years of prices" },
        { label: "Every price links to its source", icon: "link" },
      ]} />
      <div className="shell after-hero">
        <h2 className="font-display text-[22px] font-bold sm:text-[24px]">Pick your {name} model</h2>
        <TableKey><strong>Whole-job prices</strong> are what an owner paid or was quoted for the full repair. <strong>Range</strong> is lowest to highest across all repairs for that model, so it mixes small and big jobs.</TableKey>
        <ul className="mt-4 grid gap-3 min-[640px]:grid-cols-2 lg:grid-cols-3" data-models-list="">
          {models.map((item) => (
            <li key={item.slug}>
              <Link prefetch={false} href={item.href} className="flex h-full min-h-[88px] flex-col justify-center rounded-[6px] border border-n-200 bg-white px-4 py-3 text-n-900 no-underline hover:border-brand-600 hover:bg-brand-50">
                <span className="font-display text-[18px] font-bold">{name} {item.model} →</span>
                <span className="mt-1 text-[14px] leading-5 text-n-600">{pricesWord(item.whole)} for whole jobs · {item.repairs === 1 ? "1 repair" : item.repairs + " repairs"}</span>
                <span className="text-[14px] leading-5 text-n-600 tabular-nums">Range {span(item)}{yearSpan(item.yearMin, item.yearMax) ? " · " + yearSpan(item.yearMin, item.yearMax) : ""}</span>
              </Link>
            </li>
          ))}
        </ul>
        <p className="mt-8 max-w-[70ch] text-[16px] leading-7 text-n-700">Don't see your model? Its prices are still on the <Link className="font-semibold text-brand-700 underline" href={"/" + brand}>{name} repair pages</Link>. If you paid for a repair, <Link className="font-semibold text-brand-700 underline" href={"/add?brand=" + brand}>adding your price</Link> helps it get a page of its own.</p>
      </div>
    </div>
  );
}

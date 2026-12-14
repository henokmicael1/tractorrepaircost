import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { HeroListCard, LandingHero, StatsStrip, TableKey } from "@/components/landing-hero";
import { brandContentBySlug } from "../../../content/brands";
import { repairContent } from "../../../content/repairs";
import { money, pricesWord } from "@/lib/format";
import { getAllPrices } from "@/lib/catalog";
import type { PriceRecord } from "@/lib/normalize";
import { costTitleBrand, fitDescription, isCatchAllRepair, repairLabel, repairPhrase, seoStats, socialImages } from "@/lib/seo";
import { modelSlug } from "@/lib/search";
import { modelSlugPattern } from "@/lib/slugs";
import { headlinePrices, median, percentile, roundStat, statPrice, typicalAmount } from "@/lib/stats";
import { monthYear } from "@/lib/present";

const reserved = new Set(["repairs", "check", "add", "methodology", "about", "shops", "admin", "api", "privacy", "brands", "share", "labor-rates", "guides", "data"]);

/** Repairs for one brand with five or more whole-job prices, most prices first. */
function repairTops(own: PriceRecord[]) {
  const groups = new Map<string, PriceRecord[]>();
  for (const price of own) {
    if (isCatchAllRepair(price.repairSlug)) continue;
    const list = groups.get(price.repairSlug);
    if (list) list.push(price);
    else groups.set(price.repairSlug, [price]);
  }
  return [...groups.entries()]
    .map(([slug, rows]) => {
      const head = headlinePrices(rows).rows.map(statPrice).sort((a, b) => a - b);
      return { slug, phrase: repairPhrase(slug, rows[0]?.repair ?? slug), count: head.length, median: head.length ? roundStat(median(head)) : 0 };
    })
    .filter((item) => item.count >= 5)
    .sort((a, b) => b.count - a.count || a.slug.localeCompare(b.slug));
}

export async function generateMetadata({ params }: { params: Promise<{ brand: string }> }): Promise<Metadata> {
  const { brand } = await params;
  const info = brandContentBySlug(brand);
  const all = await getAllPrices();
  const name = info?.name ?? all.find((price) => price.brandSlug === brand)?.brand;
  if (!name || reserved.has(brand)) return { title: "Page not found" };
  const own = all.filter((price) => price.brandSlug === brand);
  const stats = seoStats(own);
  const title = costTitleBrand(name, stats.count);
  const lead = stats.count === 0 ? `Real prices for ${name} tractor repairs, each with a source link.` : `${stats.count} real prices for ${name} tractor repairs. `;
  const extras = repairTops(own).slice(0, 4).map((_, index, list) => "Median " + list.slice(0, index + 1).map((item) => `${item.phrase} ${money(item.median)}`).join(", ") + ". ");
  const description = stats.count === 0 ? lead : fitDescription(lead, extras, "Each price links to its source.");
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/${brand}` },
    robots: stats.count >= 3 ? { index: true, follow: true } : { index: false, follow: true },
    openGraph: { type: "website", siteName: site.name, images: socialImages, title, description, url: `${siteOrigin}/${brand}` },
    twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
  };
}

export default async function BrandPage({ params }: { params: Promise<{ brand: string }> }) {
  const { brand } = await params;
  if (reserved.has(brand) || brand === "unknown") notFound();
  const all = await getAllPrices();
  const info = brandContentBySlug(brand);
  const sample = all.find((price) => price.brandSlug === brand);
  if (!info && !sample) notFound();
  const name = info?.name ?? sample?.brand ?? brand;
  const own = all.filter((price) => price.brandSlug === brand);
  const stats = seoStats(own);
  const newest = [...own].sort((a, b) => (b.year ?? 0) - (a.year ?? 0))[0];
  const bySlug = new Map<string, PriceRecord[]>();
  for (const price of own) {
    const list = bySlug.get(price.repairSlug);
    if (list) list.push(price);
    else bySlug.set(price.repairSlug, [price]);
  }
  const known = new Set(repairContent.map((repair) => repair.slug));
  const rowsFor = (slug: string, fallback: string) => {
    const rows = bySlug.get(slug) ?? [];
    const set = headlinePrices(rows).rows.map(statPrice).sort((a, b) => a - b);
    const typical = typicalAmount(set);
    const band = set.length >= 5 ? money(roundStat(percentile(set, 0.25))) + "–" + money(roundStat(percentile(set, 0.75))) : null;
    const span = set.length ? (set[0] === set[set.length - 1] ? money(set[0] ?? 0) : money(set[0] ?? 0) + "–" + money(set[set.length - 1] ?? 0)) : null;
    return { slug, name: repairLabel(slug, fallback), count: set.length, total: rows.length, typical: typical === null ? null : money(typical), typicalValue: typical, band, span };
  };
  const cards = [
    ...repairContent.map((repair) => rowsFor(repair.slug, repair.name)),
    ...[...bySlug.keys()].filter((slug) => !known.has(slug) && !isCatchAllRepair(slug)).map((slug) => rowsFor(slug, bySlug.get(slug)?.[0]?.repair ?? slug)),
  ].sort((a, b) => b.count - a.count || b.total - a.total);
  const tops = repairTops(own);
  const modelCounts = new Map<string, { name: string; slug: string; count: number }>();
  for (const price of own) {
    if (!price.model) continue;
    const slug = modelSlug(price.model);
    if (!modelSlugPattern.test(slug)) continue;
    const current = modelCounts.get(slug) ?? { name: price.model, slug, count: 0 };
    current.count += 1;
    modelCounts.set(slug, current);
  }
  const models = [...modelCounts.values()].filter((item) => item.count >= 3).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const linked = cards.filter((card) => card.count >= 3);
  const crumbs = [{ href: "/", label: "Home" }, { label: name }];
  const itemList = linked.length > 0
    ? {
        "@context": "https://schema.org",
        "@type": "ItemList",
        name: `${name} tractor repair costs`,
        itemListElement: linked.map((card, index) => ({ "@type": "ListItem", position: index + 1, name: `${name} ${card.name} Cost`, url: `${siteOrigin}/${brand}/${card.slug}` })),
      }
    : null;
  const intro = stats.count === 0
    ? `We do not have whole-job prices for ${name} yet.`
    : `We have ${stats.count} whole-job prices for ${name} tractor repairs across ${cards.filter((card) => card.count > 0).length} types of repair.${tops.length ? ` The most reported are ${tops.slice(0, 3).map((item) => `${item.phrase} (${item.count} prices, median ${money(item.median)})`).join(", ")}.` : ""} Every price links to the post or source it came from.`;
  const ready = cards.filter((card) => card.count >= 5);
  const few = cards.filter((card) => card.count > 0 && card.count < 5);
  const none = cards.filter((card) => card.count === 0);
  const costly = [...ready.filter((card) => card.count >= 10)].sort((a, b) => (b.typicalValue ?? 0) - (a.typicalValue ?? 0))[0];
  const common = tops[0];
  const answer = stats.count === 0
    ? "No " + name + " prices yet."
    : common
      ? "Most-reported " + name + " repair: " + common.phrase + ", typically " + money(common.median) + "."
      : stats.count + " real " + name + " repair prices so far.";
  const sub = stats.count === 0
    ? "If you paid for a " + name + " repair, adding your price helps the next owner."
    : (costly && common && costly.slug !== common.slug && costly.typicalValue ? "Of repairs with 10 or more prices, the costliest is " + repairPhrase(costly.slug, costly.name) + ", at about " + money(costly.typicalValue) + ". " : "") + "Every price links to the post it came from.";
  const picker = linked.slice(0, 6).map((card) => ({ href: "/" + brand + "/" + card.slug, label: card.name, note: pricesWord(card.count), value: card.count >= 5 ? card.typical : null }));
  return (
    <div>
      <LandingHero
        crumbs={crumbs}
        crumbExtra={itemList ? [itemList] : []}
        eyebrow={name + " · real repair prices"}
        title={name + " Tractor Repair Costs"}
        answer={answer}
        sub={sub}
        chips={[{ href: "/check?brand=" + brand, label: "Check my quote", strong: true }, { href: "#repairs", label: "All " + name + " repairs" }, { href: "/add?brand=" + brand, label: "Add what you paid" }]}
        aside={picker.length ? <HeroListCard title={"What needs fixing? Pick your repair"} rows={picker} footer="Price shown is typical (the middle price), once a repair has 5 prices." /> : undefined}
      />
      <StatsStrip items={[
        { value: String(stats.count), label: "Real " + name + " prices" },
        { value: String(cards.filter((card) => card.count > 0).length), label: "Repairs priced" },
        { value: newest ? monthYear(newest.year, newest.month) ?? "—" : "—", label: "Newest price" },
        { label: "Every price links to its source", icon: "link" },
      ]} />
      <div className="shell after-hero">
      <h2 id="repairs" className="font-display text-[22px] font-bold sm:text-[24px]">{name} repair costs by repair</h2>
      <TableKey><strong>Typical</strong> is the middle price: half of owners paid more, half paid less. <strong>Most paid between</strong> is where the middle half of prices fall. We show these once a repair has 5 prices. <Link className="font-semibold text-brand-700 underline" href="/methodology">How we collect prices</Link></TableKey>
      {ready.length > 0 ? (
        <>
          <table className="mt-3 hidden w-full text-left md:table">
            <thead>
              <tr className="h-10 border-b border-n-300 text-[13px] font-semibold text-n-600">
                <th className="pr-4">Repair</th><th>Typical price</th><th>Most paid between</th><th>Lowest to highest</th><th className="text-right">Prices</th>
              </tr>
            </thead>
            <tbody>
              {ready.map((repair) => (
                <tr key={repair.slug} className="h-14 border-b border-n-200 hover:bg-n-50">
                  <td className="pr-4"><Link className="inline-flex min-h-11 items-center font-semibold text-n-900 no-underline hover:underline" href={"/" + brand + "/" + repair.slug}>{repair.name}</Link></td>
                  <td className="font-display text-[20px] font-bold tabular-nums">{repair.typical}</td>
                  <td className="tabular-nums">{repair.band}</td>
                  <td className="text-[15px] text-n-600 tabular-nums">{repair.span}</td>
                  <td className="text-right tabular-nums">{repair.count}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="mt-3 divide-y divide-n-200 border-y border-n-200 md:hidden">
            {ready.map((repair) => (
              <li key={repair.slug}>
                <Link className="flex min-h-16 items-center justify-between gap-3 py-2 text-n-900 no-underline" href={"/" + brand + "/" + repair.slug}>
                  <span className="min-w-0"><span className="block font-semibold">{repair.name}</span><span className="block text-[14px] text-n-600">Most paid {repair.band} · {pricesWord(repair.count)}</span></span>
                  <span className="shrink-0 text-right"><span className="block font-display text-[20px] font-bold tabular-nums">{repair.typical}</span><span className="block text-[12px] text-n-600">typical</span></span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      {few.length > 0 ? (
        <section className="mt-8">
          <h3 className="font-display text-[18px] font-bold">Fewer than 5 prices so far</h3>
          <p className="mt-1 text-[15px] text-n-600">Too few for a typical price, but each one is real and linked to its source.</p>
          <ul className="mt-3 grid gap-2 sm:grid-cols-2">
            {few.map((repair) => (
              <li key={repair.slug}><Link className="flex min-h-12 items-center justify-between gap-3 rounded-[4px] border border-n-200 px-3 py-2 text-n-900 no-underline hover:bg-brand-50" href={"/" + brand + "/" + repair.slug}><span className="font-semibold">{repair.name}</span><span className="shrink-0 text-[14px] text-n-600 tabular-nums">{repair.span} · {pricesWord(repair.count)}</span></Link></li>
            ))}
          </ul>
        </section>
      ) : null}
      {none.length > 0 ? (
        <section className="mt-8">
          <h3 className="font-display text-[18px] font-bold">No {name} prices yet</h3>
          <p className="mt-1 text-[15px] text-n-600">Paid for one of these? <Link className="font-semibold text-brand-700 underline" href={"/add?brand=" + brand}>Add what you paid</Link>. It takes about a minute and we never ask your name.</p>
          <ul className="mt-3 flex flex-wrap gap-2">
            {none.map((repair) => (
              <li key={repair.slug}><Link className="inline-flex min-h-11 items-center rounded-[4px] border border-dashed border-n-300 px-3 text-[14px] font-semibold text-n-700 no-underline hover:bg-n-50" href={"/add?brand=" + brand + "&repair=" + repair.slug}>{repair.name}</Link></li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="mt-10">
        <h2 className="font-display text-[22px] font-bold">About these prices</h2>
        <p className="mt-2 max-w-[70ch] text-[16px] leading-7 text-n-700">{intro}</p>
      </section>
      {models.length > 0 ? (
        <section className="mt-10">
          <h2 className="font-display text-[22px] font-bold">{name} models with prices</h2>
          <ul className="mt-3 flex flex-wrap gap-2">
            {models.map((item) => (
              <li key={item.slug}><Link className="inline-flex h-10 items-center rounded-[4px] border border-n-300 px-3 text-[14px] font-semibold text-n-900 no-underline" href={`/${brand}/model/${item.slug}`}>{name} {item.name} · {pricesWord(item.count)}</Link></li>
            ))}
          </ul>
        </section>
      ) : null}
      <section className="mt-10">
        <h2 className="font-display text-[22px] font-bold">Compare with other brands</h2>
        <p className="mt-2 text-[16px] leading-6">See the same repairs for <Link className="font-semibold text-brand-700 underline" href="/brands">every brand</Link>, or <Link className="font-semibold text-brand-700 underline" href="/repairs">browse prices by repair</Link>.</p>
      </section>
      </div>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { Breadcrumbs } from "@/components/breadcrumbs";
import { guideBySlug, guides } from "../../../../content/guides";
import { repairContentBySlug } from "../../../../content/repairs";
import { byRepair } from "@/lib/assemble";
import { getAllPrices } from "@/lib/catalog";
import { money } from "@/lib/format";
import { brandSentence, guideFacts, hourlySentence, partsSentence } from "@/lib/guides";
import { costFaqs, costIntro, dataLastModified, fitDescription, jsonLd, seoStats, socialImages } from "@/lib/seo";

const slugPattern = /^[a-z0-9-]{1,80}$/;
const GUIDE_PUBLISHED = "2026-12-14";

function longDate(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric", timeZone: "UTC" });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const guide = slugPattern.test(slug) ? guideBySlug(slug) : null;
  if (!guide) return { title: "Guide" };
  const stats = seoStats(byRepair(await getAllPrices(), slug));
  const long = `${guide.heading} Cost Guide: What Owners Paid`;
  const title = long.length <= 64 ? long : `${guide.heading} Cost Guide`;
  const lead = stats.count > 0 ? `Plain guide to ${guide.subject} cost: ${stats.count} real prices from ${money(stats.low)} to ${money(stats.high)}, median ${money(stats.median)}.` : `Plain guide to ${guide.subject} cost.`;
  const description = fitDescription(lead, [" Signs to look for.", " What changes the price.", " What to ask the shop."], "");
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/guides/${slug}` },
    openGraph: { type: "article", siteName: site.name, images: socialImages, title, description, url: `${siteOrigin}/guides/${slug}` },
    twitter: { card: "summary_large_image", images: ["/og.png"], title, description },
  };
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const guide = slugPattern.test(slug) ? guideBySlug(slug) : null;
  if (!guide) notFound();
  const rows = byRepair(await getAllPrices(), slug);
  const stats = seoStats(rows);
  const facts = guideFacts(rows);
  const content = repairContentBySlug(slug);
  const faqs = [...costFaqs(guide.subject, stats).filter((item) => !item.question.startsWith("Are the")), ...guide.faq];
  const modified = dataLastModified();
  const title = `${guide.heading} Cost: A Plain-English Guide`;
  const crumbs = [{ href: "/", label: "Home" }, { href: "/guides", label: "Guides" }, { label: guide.heading }];
  const others = guides.filter((item) => item.slug !== slug).slice(0, 2);
  const article = {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: title,
    description: guide.summary,
    mainEntityOfPage: `${siteOrigin}/guides/${slug}`,
    image: `${siteOrigin}/og.png`,
    datePublished: GUIDE_PUBLISHED,
    dateModified: modified,
    inLanguage: "en",
    author: { "@type": "Organization", name: site.name, url: siteOrigin },
    publisher: { "@type": "Organization", name: site.name, url: siteOrigin, logo: { "@type": "ImageObject", url: `${siteOrigin}/icon-512.png` } },
  };
  const faqLd = faqs.length
    ? { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map((item) => ({ "@type": "Question", name: item.question, acceptedAnswer: { "@type": "Answer", text: item.answer } })) }
    : null;
  const thin = stats.count < 5;
  return (
    <article className="shell pb-16">
      <Breadcrumbs crumbs={crumbs} extra={[article, ...(faqLd ? [faqLd] : [])]} />
      <div className="max-w-[68ch]">
        <h1 className="mt-2 font-display text-[28px] leading-[34px] font-extrabold tracking-[-0.015em] min-[640px]:text-[36px] min-[640px]:leading-[42px]">{title}</h1>
        <p className="mt-2 text-[14px] leading-5 text-n-600">By TractorRepairCost · Updated {longDate(modified)}. Every number on this page comes from a price we list, and each of those links to its source.</p>
        <section className="mt-5 rounded-[6px] border border-n-200 p-4" aria-label="Short answer">
          <p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">{thin ? "Not enough prices for a typical figure" : "Typical whole-job price"}</p>
          {thin ? (
            <p className="mt-1 text-[18px] leading-7">{stats.count > 0 ? `${stats.count} prices so far, from ${money(stats.low)} to ${money(stats.high)}.` : "No whole-job prices yet."}</p>
          ) : (
            <>
              <p className="mt-1 font-display text-[40px] leading-none font-extrabold tabular-nums">{money(stats.median)}</p>
              <p className="mt-2 text-[16px] leading-6">{stats.p25 && stats.p75 ? `Most owners paid ${money(stats.p25)} to ${money(stats.p75)}. ` : ""}The full range is {money(stats.low)} to {money(stats.high)} across {stats.count} prices. <Link className="font-semibold text-brand-700 underline" href={`/repairs/${slug}`}>See every price</Link>.</p>
            </>
          )}
        </section>
        <div className="mt-8 space-y-8 text-[18px] leading-7">
          <section>
            <h2 className="font-display text-[24px] font-semibold">What it is</h2>
            {guide.what.map((text) => <p key={text} className="mt-2">{text}</p>)}
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">Signs you may need it</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">{guide.signs.map((text) => <li key={text}>{text}</li>)}</ul>
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">What owners paid</h2>
            <p className="mt-2">{costIntro(guide.subject, stats).replace(/ Models named in these prices include [^.]*\./, "") || "We do not have whole-job prices for this repair yet."}</p>
            {brandSentence(facts, guide.subject) ? <p className="mt-2">{brandSentence(facts, guide.subject)}</p> : null}
            {partsSentence(facts) ? <p className="mt-2">{partsSentence(facts)}</p> : null}
            {facts.examples.length > 0 ? (
              <>
                <p className="mt-3 font-semibold">Three real prices, with their sources</p>
                <ul className="mt-1 space-y-2">
                  {facts.examples.map((item) => (
                    <li key={item.label}>
                      <span className="font-semibold">{item.label}: {money(item.amount)}</span> for {item.text}.{" "}
                      <a className="font-semibold text-brand-700 underline" href={item.sourceUrl} target="_blank" rel="noopener nofollow ugc">{item.sourceName} ↗</a>
                    </li>
                  ))}
                </ul>
              </>
            ) : null}
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">What changes the price</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">{(content?.whatChangesPrice ?? []).map((text) => <li key={text}>{text}</li>)}</ul>
            {guide.priceExtra.map((text) => <p key={text} className="mt-3">{text}</p>)}
            {hourlySentence(facts) ? <p className="mt-3">{hourlySentence(facts)} <Link className="font-semibold text-brand-700 underline" href="/labor-rates">See the labor rates</Link>.</p> : null}
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">Questions to ask the shop</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">{(content?.askTheShop ?? []).map((text) => <li key={text}>{text}</li>)}</ul>
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">Do it yourself or hire it out?</h2>
            {guide.diy.map((text) => <p key={text} className="mt-2">{text}</p>)}
          </section>
          {faqs.length > 0 ? (
            <section>
              <h2 className="font-display text-[24px] font-semibold">Common questions</h2>
              <dl className="mt-2 divide-y divide-n-200 border-y border-n-200">
                {faqs.map((item) => (
                  <div key={item.question} className="py-4">
                    <dt className="font-semibold">{item.question}</dt>
                    <dd className="mt-1">{item.answer}</dd>
                  </div>
                ))}
              </dl>
            </section>
          ) : null}
          <section>
            <h2 className="font-display text-[24px] font-semibold">Keep going</h2>
            <ul className="mt-2 space-y-1">
              <li><Link className="font-semibold text-brand-700 underline" href={`/repairs/${slug}`}>All {guide.subject} prices</Link></li>
              {facts.brands.map((item) => <li key={item.slug}><Link className="font-semibold text-brand-700 underline" href={`/${item.slug}/${slug}`}>{item.brand} {guide.subject} prices</Link></li>)}
              <li><Link className="font-semibold text-brand-700 underline" href={`/check?repair=${slug}`}>Check a quote you were given</Link></li>
              <li><Link className="font-semibold text-brand-700 underline" href="/data">Download all the prices as a CSV</Link></li>
              <li><Link className="font-semibold text-brand-700 underline" href="/methodology">How we get and check prices</Link></li>
              {others.map((item) => <li key={item.slug}><Link className="font-semibold text-brand-700 underline" href={`/guides/${item.slug}`}>Guide: {item.heading}</Link></li>)}
            </ul>
            <p className="mt-4 text-[14px] leading-5 text-n-600">This is general information and not a quote or a diagnosis. Prices are what owners reported{stats.yearMin !== null ? ` between ${stats.yearMin} and ${stats.yearMax}` : ""}; yours may differ.</p>
          </section>
        </div>
      </div>
    </article>
  );
}

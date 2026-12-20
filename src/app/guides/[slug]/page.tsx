import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { site, siteOrigin } from "@/config";
import { LandingHero } from "@/components/landing-hero";
import { DuotonePhoto } from "@/components/duotone-photo";
import { guideBySlug, guides } from "../../../../content/guides";
import { repairContentBySlug } from "../../../../content/repairs";
import { byRepair } from "@/lib/assemble";
import { getAllPrices } from "@/lib/catalog";
import { money } from "@/lib/format";
import { guideFacts, hourlySentence, partsSentence } from "@/lib/guides";
import { costFaqs, costIntro, dataLastModified, fitDescription, seoStats, socialImages } from "@/lib/seo";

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
  const answer = thin
    ? stats.count > 0 ? "Only " + stats.count + " prices so far, from " + money(stats.low) + " to " + money(stats.high) + "." : "No whole-job prices yet."
    : "Most owners pay about " + money(stats.median) + (stats.p25 && stats.p75 ? ", usually " + money(stats.p25) + "–" + money(stats.p75) : "") + ".";
  return (
    <article className="pb-16">
      <LandingHero
        crumbs={crumbs}
        crumbExtra={[article, ...(faqLd ? [faqLd] : [])]}
        eyebrow="Plain-English guide"
        title={title}
        answer={answer}
        sub={<>{thin ? "" : "From " + stats.count + " real prices, " + money(stats.low) + " to " + money(stats.high) + ". "}By TractorRepairCost · Updated {longDate(modified)}. Every number on this page comes from a price we list, and each of those links to its source.</>}
        asideDesktopOnly
        aside={<DuotonePhoto name="shop" width={1120} height={840} alt="A mechanic tightening a bolt on an engine, with no maker's name visible." className="h-auto w-full rounded-[8px] border border-n-200 object-cover" />}
        chips={[{ href: "/repairs/" + slug, label: "See every price", strong: true }, { href: "/check?repair=" + slug, label: "Check my quote" }, { href: "#explained", label: "Read the guide" }]}
      />
      <div className="shell after-hero">
      <div className="max-w-[72ch]">
        <section aria-label="Prices at a glance">
          <h2 className="font-display text-[24px] font-semibold">Prices at a glance</h2>
          <table className="mt-3 w-full text-left text-[16px]">
            <thead>
              <tr className="h-10 border-b border-n-300 text-[13px] font-semibold text-n-600"><th>Brand</th><th>Typical price</th><th className="text-right">Prices</th></tr>
            </thead>
            <tbody>
              <tr className="h-12 border-b border-n-200"><td className="font-semibold"><Link className="text-n-900 underline" href={"/repairs/" + slug}>All brands</Link></td><td className="font-display text-[20px] font-bold tabular-nums">{thin ? "-" : money(stats.median)}</td><td className="text-right tabular-nums">{stats.count}</td></tr>
              {facts.brands.map((item) => (
                <tr key={item.slug} className="h-12 border-b border-n-200"><td className="font-semibold"><Link className="text-n-900 underline" href={"/" + item.slug + "/" + slug}>{item.brand}</Link></td><td className="font-display text-[20px] font-bold tabular-nums">{item.count >= 5 ? money(item.median) : "-"}</td><td className="text-right tabular-nums">{item.count}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="mt-2 text-[14px] text-n-600">Typical is the middle price: half paid more, half paid less. Shown once there are 5 prices.</p>
          {facts.examples.length > 0 ? (
            <>
              <h3 className="mt-6 font-display text-[18px] font-bold">Three real prices, with their sources</h3>
              <ul className="mt-2 grid gap-2 min-[640px]:grid-cols-3">
                {facts.examples.map((item) => (
                  <li key={item.label} className="rounded-[6px] border border-n-200 p-3">
                    <p className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">{item.label}</p>
                    <p className="font-display text-[22px] font-bold tabular-nums">{money(item.amount)}</p>
                    <p className="mt-1 text-[14px] leading-5 text-n-700">{item.text}</p>
                    <a className="mt-1 inline-flex min-h-11 items-center text-[14px] font-semibold text-brand-700 underline" href={item.sourceUrl} target="_blank" rel="noopener nofollow ugc">{item.sourceName} ↗</a>
                  </li>
                ))}
              </ul>
            </>
          ) : null}
        </section>
        <div id="explained" className="mt-10 scroll-mt-24 space-y-8 text-[18px] leading-7">
          <section>
            <h2 className="font-display text-[24px] font-semibold">What it is</h2>
            {guide.what.map((text) => <p key={text} className="mt-2">{text}</p>)}
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">Signs you may need it</h2>
            <ul className="mt-2 list-disc space-y-1 pl-5">{guide.signs.map((text) => <li key={text}>{text}</li>)}</ul>
          </section>
          <section>
            <h2 className="font-display text-[24px] font-semibold">The numbers in plain words</h2>
            <p className="mt-2">{costIntro(guide.subject, stats).replace(/ Models named in these prices include [^.]*\./, "") || "We do not have whole-job prices for this repair yet."}</p>
            {partsSentence(facts) ? <p className="mt-2">{partsSentence(facts)}</p> : null}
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
      </div>
    </article>
  );
}

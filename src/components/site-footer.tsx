import Link from "next/link";
import { Mark } from "@/components/mark";
import { prepared } from "@/lib/prepared";
import { repairLabel } from "@/lib/seo";

export function SiteFooter() {
  const facts = prepared.facts;
  return (
    <footer className="bg-ink text-white">
      <div className="mx-auto grid w-full max-w-[1200px] gap-8 px-4 py-12 sm:px-6 md:grid-cols-2 lg:grid-cols-[1fr_1fr_1fr_1fr_1.35fr]">
        <div className="flex items-center gap-2 font-display text-[16px] font-extrabold tracking-[0.04em] uppercase">
          <Mark size={32} />
          Tractor Repair Cost
        </div>
        <FooterCol title="Prices" links={[["/repairs", "Repairs"], ["/guides", "Repair guides"], ["/brands", "Brands"], ["/labor-rates", "Labor rates"]]} />
        <FooterCol title="Tools" links={[["/check", "Check a quote"], ["/repair-or-replace", "Repair or replace?"], ["/add", "Add your price"]]} />
        <FooterCol title="About" links={[["/about", "About"], ["/methodology", "How we get prices"], ["/privacy", "Privacy"]]} />
        <FooterCol title="Data" links={[["/data", "Download the data (CSV)"], ["/methodology", "Method"], ["/privacy", "What we count"], ["mailto:privacy@tractorrepaircost.com", "privacy@tractorrepaircost.com"]]} />
      </div>
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-8 sm:px-6">
        <nav aria-label="Popular price pages" className="border-t border-white/15 pt-6">
          <h2 className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[var(--on-ink)]">Popular price pages</h2>
          <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1">
            {prepared.brands.slice(0, 6).map((brand) => (
              <li key={brand.slug}><Link className="inline-flex min-h-8 items-center text-[14px] text-[var(--on-ink)] no-underline hover:underline" href={`/${brand.slug}`}>{brand.name} repair costs</Link></li>
            ))}
            {prepared.repairs.filter((repair) => repair.count >= 8).slice(0, 6).map((repair) => (
              <li key={repair.slug}><Link className="inline-flex min-h-8 items-center text-[14px] text-[var(--on-ink)] no-underline hover:underline" href={`/repairs/${repair.slug}`}>{repairLabel(repair.slug, repair.name)} cost</Link></li>
            ))}
          </ul>
        </nav>
      </div>
      <div className="mx-auto w-full max-w-[1200px] px-4 pb-10 text-[14px] leading-5 text-[var(--on-ink)] sm:px-6">
        <p>Data updated {facts.updated ?? "this month"} · {facts.priceLabel} · Independent. Not affiliated with or endorsed by any tractor maker.</p>
      </div>
    </footer>
  );
}

function FooterCol({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav aria-label={title}>
      <h2 className="text-[12px] font-semibold tracking-[0.06em] uppercase text-[var(--on-ink)]">{title}</h2>
      <ul className="mt-3">
        {links.map(([href, label]) => (
          <li key={href + label}>
            {href.startsWith("mailto:") ? (
              <a className="inline-flex min-h-11 max-w-full items-center whitespace-nowrap text-[15px] text-[var(--on-ink)] no-underline hover:underline md:min-h-8" href={href}>{label}</a>
            ) : (
              <Link className="inline-flex min-h-11 items-center text-[15px] text-[var(--on-ink)] no-underline hover:underline md:min-h-8" href={href}>{label}</Link>
            )}
          </li>
        ))}
      </ul>
    </nav>
  );
}

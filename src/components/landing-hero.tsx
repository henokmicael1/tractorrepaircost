import Link from "next/link";
import type { ReactNode } from "react";
import { Check, Clock, Link2 } from "lucide-react";
import { Breadcrumbs, type Crumb } from "@/components/breadcrumbs";

export type HeroChip = { href: string; label: string; strong?: boolean };

/**
 * Dark answer-first band in the same visual language as the home hero:
 * light breadcrumbs, a small eyebrow, a big heading, one plain answer line, chips.
 * Every number passed in must already be computed from the price rows.
 */
export function LandingHero({
  crumbs,
  crumbExtra,
  eyebrow,
  title,
  answer,
  sub,
  chips = [],
  chipsLabel,
  aside,
  asideDesktopOnly = false,
  children,
}: {
  crumbs?: Crumb[];
  crumbExtra?: object[];
  eyebrow?: string;
  title: string;
  answer?: ReactNode;
  sub?: ReactNode;
  chips?: HeroChip[];
  chipsLabel?: string;
  aside?: ReactNode;
  asideDesktopOnly?: boolean;
  children?: ReactNode;
}) {
  return (
    <section className="bg-ink text-white" data-hero="">
      <div className={"mx-auto grid w-full max-w-[1200px] gap-6 px-4 pt-3 pb-8 sm:px-6 lg:pb-12 " + (aside ? "lg:grid-cols-[minmax(0,1fr)_minmax(0,440px)] lg:items-start lg:gap-10" : "")}>
        <div className="min-w-0">
          {crumbs ? <Breadcrumbs crumbs={crumbs} extra={crumbExtra} tone="dark" /> : null}
          {eyebrow ? <p className="mt-3 text-[12px] font-semibold tracking-[0.06em] text-[var(--on-ink)] uppercase">{eyebrow}</p> : null}
          <h1 className="mt-2 max-w-[22ch] font-display text-[30px] leading-[36px] font-extrabold tracking-[-0.02em] sm:text-[42px] sm:leading-[48px]">{title}</h1>
          {answer ? <p className="mt-4 max-w-[34ch] font-display text-[22px] leading-[30px] font-bold sm:text-[26px] sm:leading-[34px]" data-answer="">{answer}</p> : null}
          {sub ? <p className="mt-3 max-w-[56ch] text-[16px] leading-6 text-[var(--on-ink)] sm:text-[17px] sm:leading-7">{sub}</p> : null}
          {children}
          {chips.length > 0 ? (
            <div className="mt-5">
              {chipsLabel ? <p className="mb-2 text-[13px] font-semibold text-[var(--on-ink)]">{chipsLabel}</p> : null}
              <ul className="flex flex-wrap gap-2">
                {chips.map((chip) => (
                  <li key={chip.href + chip.label}>
                    <Link prefetch={false} href={chip.href} className={"inline-flex min-h-11 items-center rounded-[4px] border px-3 text-[14px] font-semibold no-underline " + (chip.strong ? "border-brand-600 bg-brand-700 text-white hover:bg-brand-800" : "border-white/50 text-white hover:bg-white/10")}>
                      {chip.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </div>
        {aside ? <div className={"min-w-0 lg:mt-12 " + (asideDesktopOnly ? "hidden lg:block" : "")}>{aside}</div> : null}
      </div>
    </section>
  );
}

export type StripItem = { value?: string; label: string; icon?: "link" | "check" | "clock"; href?: string };

/** Light strip under the hero, like the home page stats strip. */
export function StatsStrip({ items }: { items: StripItem[] }) {
  return (
    <section aria-label="At a glance" className="border-b border-n-200 bg-n-50">
      <ul className="mx-auto grid w-full max-w-[1200px] grid-cols-2 gap-x-4 gap-y-5 px-4 py-5 sm:px-6 lg:grid-cols-4 lg:items-center lg:gap-0 lg:py-6">
        {items.map((item, index) => (
          <li key={item.label} className={"min-w-0 " + (index > 0 ? "lg:border-l lg:border-n-200 lg:pl-8" : "")}>
            {item.value ? (
              <>
                <p className="font-display text-[24px] leading-none font-bold text-ink tabular-nums lg:text-[28px]">{item.value}</p>
                <p className="mt-1.5 text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">{item.label}</p>
              </>
            ) : (
              <p className="flex items-center gap-2 text-[15px] leading-5 text-n-900">
                {item.icon === "link" ? <Link2 className="size-5 shrink-0 text-brand-700" aria-hidden /> : item.icon === "clock" ? <Clock className="size-5 shrink-0 text-brand-700" aria-hidden /> : <Check className="size-5 shrink-0 text-brand-700" aria-hidden />}
                {item.href ? <Link className="font-semibold text-n-900 underline" href={item.href}>{item.label}</Link> : <span>{item.label}</span>}
              </p>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

/** One plain sentence that explains the table columns. */
export function TableKey({ children }: { children: ReactNode }) {
  return <p className="mt-2 max-w-[80ch] rounded-[4px] bg-brand-50 px-3 py-2 text-[14px] leading-5 text-n-700" data-table-key="">{children}</p>;
}

/** White card list used beside the hero text: repair name on the left, price on the right. */
export function HeroListCard({ title, rows, footer }: { title: string; rows: { href: string; label: string; value?: string | null; note?: string }[]; footer?: ReactNode }) {
  return (
    <section className="rounded-[8px] bg-white p-4 text-n-900 sm:p-5">
      <h2 className="text-[12px] font-semibold tracking-[0.06em] text-n-600 uppercase">{title}</h2>
      <ul className="mt-2 divide-y divide-n-200">
        {rows.map((row) => (
          <li key={row.href}>
            <Link prefetch={false} href={row.href} className="flex min-h-12 items-center justify-between gap-3 py-1.5 text-n-900 no-underline hover:text-brand-700">
              <span className="min-w-0 font-semibold">{row.label}{row.note ? <span className="block text-[13px] font-normal text-n-600">{row.note}</span> : null}</span>
              {row.value ? <span className="shrink-0 font-display text-[18px] font-bold tabular-nums">{row.value}</span> : <span aria-hidden className="text-n-500">→</span>}
            </Link>
          </li>
        ))}
      </ul>
      {footer ? <div className="mt-2 text-[13px] leading-5 text-n-600">{footer}</div> : null}
    </section>
  );
}

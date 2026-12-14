import Link from "next/link";
import { Flag, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { money, safeHttp, sourceHost } from "@/lib/format";
import type { PriceRecord } from "@/lib/normalize";
import { monthYear } from "@/lib/present";
import { bundledModelPages } from "@/lib/catalog";
import { modelHref } from "@/lib/slugs";

export function PriceList({ rows, showBrand = false, linkModels = true }: { rows: PriceRecord[]; showBrand?: boolean; linkModels?: boolean }) {
  if (rows.length === 0) return <p className="py-4 text-[16px] text-n-600">No prices match these filters.</p>;
  return (
    <>
      <div className="hidden md:block">
        <table className="w-full border-collapse text-left">
          <thead>
            <tr className="h-10 bg-n-50 text-[13px] font-semibold text-n-600">
              <th className="px-4 text-right">Price</th>
              <th className="px-2">Paid or quoted</th>
              <th className="px-2">Shop</th>
              <th className="px-2">{showBrand ? "Brand" : "Model"}</th>
              <th className="px-2">When</th>
              <th className="px-2">Source</th>
              <th className="w-11" />
            </tr>
          </thead>
          <tbody>
            {rows.map((price) => <DesktopRow key={price.id} price={price} showBrand={showBrand} linkModels={linkModels} />)}
          </tbody>
        </table>
      </div>
      <ul className="md:hidden">
        {rows.map((price) => <MobileRow key={price.id} price={price} showBrand={showBrand} linkModels={linkModels} />)}
      </ul>
    </>
  );
}

function who(price: PriceRecord) {
  if (price.provider === "dealer") return "Dealer";
  if (price.provider === "independent") return "Independent";
  if (price.provider === "diy") return "DIY";
  return "—";
}

/** Model name, linked to its model page when the model has one. */
function ModelName({ price, link }: { price: PriceRecord; link: boolean }) {
  if (!price.model) return null;
  const href = link ? modelHref(price.brandSlug, price.model, bundledModelPages) : null;
  return href ? <Link prefetch={false} className="font-semibold text-brand-700 underline" href={href}>{price.model}</Link> : <>{price.model}</>;
}

function DesktopRow({ price, showBrand, linkModels }: { price: PriceRecord; showBrand: boolean; linkModels: boolean }) {
  const host = sourceHost(safeHttp(price.sourceUrl));
  const when = monthYear(price.year, price.month);
  return (
    <tr className="h-14 border-b border-n-200 hover:bg-n-50" data-testid="price-row">
      <td className="px-4 text-right font-display text-[20px] leading-6 font-bold tabular-nums">{money(price.price)}</td>
      <td className="px-2"><Status price={price} /></td>
      <td className="px-2">{price.provider ? <Badge tone="neutral">{who(price)}</Badge> : <span className="text-n-500">—</span>}</td>
      <td className="px-2 text-[15px]">{showBrand ? price.brand : price.model ? <ModelName price={price} link={linkModels} /> : "—"}</td>
      <td className="px-2 text-[14px] text-n-600">{when ?? "—"}</td>
      <td className="px-2">{host && price.sourceUrl ? <a className="inline-flex min-h-11 items-center text-[14px] font-semibold text-brand-700 underline" href={price.sourceUrl} target="_blank" rel="noopener nofollow ugc">{host} ↗</a> : <span className="text-[14px] text-n-600">Owner submitted</span>}</td>
      <td className="px-1"><FlagLink id={price.id} /></td>
    </tr>
  );
}

function MobileRow({ price, showBrand, linkModels }: { price: PriceRecord; showBrand: boolean; linkModels: boolean }) {
  const host = sourceHost(safeHttp(price.sourceUrl));
  const when = monthYear(price.year, price.month);
  return (
    <li className="flex min-h-[72px] items-start justify-between gap-2 border-b border-n-200 py-2" data-testid="price-row">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2">
          <span className="font-display text-[20px] font-bold tabular-nums">{money(price.price)}</span>
          <Status price={price} />
          <span className="text-[14px] text-n-600">{when}</span>
        </p>
        <p className="mt-1 text-[15px] text-n-700">{showBrand || !price.model ? [showBrand ? price.brand : null, price.provider ? who(price) : null].filter(Boolean).join(" · ") || "—" : <><ModelName price={price} link={linkModels} />{price.provider ? " · " + who(price) : ""}</>}</p>
        {host && price.sourceUrl ? <a className="mt-1 inline-flex min-h-11 items-center break-all text-[14px] font-semibold text-brand-700 underline" href={price.sourceUrl} target="_blank" rel="noopener nofollow ugc">{host} ↗</a> : null}
      </div>
      <FlagLink id={price.id} />
    </li>
  );
}

function Status({ price }: { price: PriceRecord }) {
  return (
    <span className="inline-flex items-center gap-1">
      <Badge tone={price.kind === "quoted" ? "quoted" : "paid"}>{price.kind === "quoted" ? "Quoted" : "Paid"}</Badge>
      {price.verified ? <Badge tone="neutral"><ShieldCheck className="size-3" aria-hidden /> Verified</Badge> : null}
    </span>
  );
}

function FlagLink({ id }: { id: string }) {
  return (
    <a className="inline-flex size-11 items-center justify-center text-n-600" href={`mailto:privacy@tractorrepaircost.com?subject=${encodeURIComponent(`Price ${id}`)}`} aria-label="Report this price">
      <Flag className="size-4" aria-hidden />
    </a>
  );
}

export function CompareList({ rows }: { rows: PriceRecord[] }) {
  return (
    <ul className="mt-3 divide-y divide-n-200 border-y border-n-200">
      {rows.map((price) => {
        const host = sourceHost(safeHttp(price.sourceUrl));
        return (
          <li key={price.id} className="flex min-h-11 items-center justify-between gap-3 py-1 text-[15px]">
            <span className="font-display text-[20px] font-bold tabular-nums">{money(price.price)}</span>
            <span className="min-w-0 flex-1 text-n-600">{price.kind === "quoted" ? "Quoted" : "Paid"}{price.model ? ` · ${price.model}` : ""}</span>
            {host && price.sourceUrl ? <a className="inline-flex min-h-11 items-center break-all text-right text-[14px] font-semibold text-brand-700 underline" href={price.sourceUrl} target="_blank" rel="noopener nofollow ugc">{host} ↗</a> : <span className="text-n-600">Owner</span>}
          </li>
        );
      })}
    </ul>
  );
}

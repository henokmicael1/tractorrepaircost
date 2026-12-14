import type { Metadata } from "next";
import Link from "next/link";
import { site, siteOrigin } from "@/config";
import { money } from "@/lib/format";
import { prices } from "@/lib/assemble";
import { median, roundStat, statPrice } from "@/lib/stats";

export const metadata: Metadata = {
  title: { absolute: `Dealer vs independent tractor labor rates | ${site.name}` },
  description: "Labor-only prices owners reported, split between dealer and independent shops. These are not mixed into whole-job typical prices.",
  alternates: { canonical: "/labor-rates" },
  openGraph: { title: "Dealer vs independent tractor labor rates", url: `${siteOrigin}/labor-rates` },
};

export default async function LaborRatesPage() {
  const all = await prices();
  const labor = all.filter((price) => price.priceType === "labor");
  const dealer = labor.filter((price) => price.provider === "dealer").map(statPrice).sort((a, b) => a - b);
  const independent = labor.filter((price) => price.provider === "independent").map(statPrice).sort((a, b) => a - b);
  return (
    <article className="max-w-prose">
      <h1 className="font-display text-[32px] font-bold leading-[38px]">Dealer vs independent labor</h1>
      <p className="mt-3 text-[18px] leading-7">
        These are labor-only prices. They stay out of the typical whole-job price on each repair page.
      </p>
      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <RateCard label="Dealer" values={dealer} />
        <RateCard label="Independent" values={independent} />
      </div>
      <p className="mt-8 text-[18px] leading-7">
        A labor line is one part of a bill. Compare a shop quote with the whole-job prices on the repair page, then ask what is included.
      </p>
      <p className="mt-4"><Link className="text-field underline" href="/methodology">How we get these prices</Link></p>
    </article>
  );
}

function RateCard({ label, values }: { label: string; values: number[] }) {
  const mid = values.length ? median(values) : 0;
  return (
    <section className="panel p-5">
      <h2 className="font-display text-[22px] font-semibold">{label}</h2>
      {values.length === 0 ? <p className="mt-2 text-[18px]">No labor-only prices yet.</p> : (
        <>
          <p className="nums mt-2 font-display text-[40px] font-semibold">{values.length >= 3 ? money(roundStat(mid)) : "—"}</p>
          <p className="mt-2 text-[16px] text-muted">{values.length} prices · {money(values[0] ?? 0)} to {money(values[values.length - 1] ?? 0)}</p>
          {values.length < 3 ? <p className="mt-2 text-[16px]">Too few to call a typical rate.</p> : null}
        </>
      )}
    </section>
  );
}

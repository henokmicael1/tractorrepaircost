import type { Metadata } from "next";
import Link from "next/link";
import { site } from "@/config";
import { cardSummary, getPublishedGroups, matchesQuery } from "@/lib/catalog";
import { money, pricesWord } from "@/lib/format";

export const metadata: Metadata = {
  title: { absolute: `${site.name}: real prices tractor owners paid for repairs` },
  description: "Search a tractor brand and repair. See the prices owners paid, then check a shop quote.",
  alternates: { canonical: "/" },
};

export default async function HomePage({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q = "" } = await searchParams;
  const query = q.trim();
  const groups = (await getPublishedGroups()).filter((group) => matchesQuery(group, query));

  return (
    <div>
      <p className="text-sm font-bold uppercase tracking-wide text-forest">Real prices from owners</p>
      <h1 className="mt-1 font-serif text-4xl leading-tight text-forest-dark">What did that repair really cost?</h1>
      <p className="mt-3 text-lg leading-snug">Look up a repair. Then see if the quote in your hand is fair.</p>

      <form action="/" method="get" className="mt-5" role="search">
        <label htmlFor="q" className="font-bold">
          Brand and repair
        </label>
        <input
          id="q"
          name="q"
          defaultValue={query}
          placeholder="Kubota clutch"
          enterKeyHint="search"
          className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg"
        />
        <button type="submit" className="mt-3 inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-forest text-lg font-bold text-white">
          Search
        </button>
      </form>

      {query === "" ? (
        <ol className="mt-5 space-y-1 text-base text-muted">
          <li>1. Search the repair</li>
          <li>2. See what owners paid</li>
          <li>3. Check your quote</li>
          <li>4. Share what you paid</li>
        </ol>
      ) : null}

      <section className="mt-8">
        <h2 className="text-xl font-bold">{query ? "Matching repairs" : "Popular repairs"}</h2>
        {groups.length === 0 ? (
          <p className="mt-3 text-lg">
            {query
              ? "No page matches that yet. Try a brand and a job, like Kubota clutch."
              : "No repair has enough prices to show yet."}{" "}
            <Link className="font-bold text-forest underline" href="/share">
              Share what you paid
            </Link>
            .
          </p>
        ) : (
          <ul className="mt-3 space-y-3">
            {groups.map((group) => {
              const summary = cardSummary(group.prices);
              return (
                <li key={`${group.brandSlug}/${group.repairSlug}`}>
                  <Link
                    href={`/${group.brandSlug}/${group.repairSlug}`}
                    className="block rounded-3xl border border-line bg-card p-4 shadow-sm"
                  >
                    <p className="text-sm font-bold text-forest">{group.brand}</p>
                    <p className="text-xl font-bold leading-snug">{group.repair}</p>
                    <p className="mt-1 text-muted">
                      {pricesWord(group.prices.length)} · typical {money(summary.median)}
                    </p>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}

import type { Metadata } from "next";
import { headers } from "next/headers";
import { hasAdminSession } from "@/lib/admin-auth";
import { money, providerLabel } from "@/lib/format";
import { listSubmissions, type SubmissionCard } from "@/lib/submissions";
import { usageReport, type UsageReport } from "@/lib/events";

export const metadata: Metadata = {
  title: "Review shared prices",
  robots: { index: false, follow: false },
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const params = await searchParams;
  const signedIn = await hasAdminSession(await headers());
  if (!signedIn) {
    const message =
      params.error === "setup"
        ? "The review token is not set up yet."
        : params.error === "rate"
          ? "Please wait a little while, then try again."
          : params.error === "token"
            ? "That token did not match."
            : "Enter the review token to see prices people shared.";
    return (
      <div className="shell max-w-[640px]">
        <h1 className="font-display text-4xl leading-tight text-forest-dark">Owner review</h1>
        <p className="mt-3 text-lg">{message}</p>
        <form action="/api/admin/login" method="post" className="mt-5 space-y-4">
          <div>
            <label htmlFor="token" className="font-bold">
              Review token
            </label>
            <input
              id="token"
              name="token"
              type="password"
              autoComplete="current-password"
              required
              className="mt-2 w-full min-h-14 rounded-2xl border-2 border-line bg-card px-4 text-lg"
            />
          </div>
          <button type="submit" className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl bg-forest text-lg font-bold text-white">
            Open review
          </button>
        </form>
      </div>
    );
  }

  const rows = await listSubmissions("production");
  const usage = await usageReport();
  const waiting = rows.filter((row) => row.status === "pending");
  const reviewed = rows.filter((row) => row.status !== "pending");

  return (
    <div className="shell">
      <h1 className="font-display text-4xl leading-tight text-forest-dark">Review shared prices</h1>
      <p className="mt-3 text-lg">Approve a price to show it on the site. Reject it to leave it off.</p>
      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <form action="/api/admin/export" method="get">
          <button type="submit" className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-forest px-4 text-center font-bold text-forest">
            Download submissions
          </button>
        </form>
        <form action="/api/admin/invoices" method="get">
          <button type="submit" className="inline-flex min-h-14 w-full items-center justify-center rounded-2xl border-2 border-forest px-4 text-center font-bold text-forest">
            Download invoice photos
          </button>
        </form>
      </div>

      <Usage usage={usage} />

      <section className="mt-6">
        <h2 className="text-xl font-bold">{waiting.length === 0 ? "Nothing is waiting" : `${waiting.length} waiting`}</h2>
        {waiting.length === 0 ? <p className="mt-2 text-muted">When an owner shares a price, it shows up here.</p> : null}
        <ul className="mt-3 space-y-4">
          {waiting.map((row) => (
            <li key={row.id} className="rounded-3xl panel p-4">
              <SubmissionBody row={row} />
              <form action="/api/admin/decision" method="post" className="mt-4 grid grid-cols-2 gap-3">
                <input type="hidden" name="id" value={row.id} />
                <button name="decision" value="approved" className="min-h-14 rounded-2xl bg-forest font-bold text-white">
                  Approve
                </button>
                <button name="decision" value="rejected" className="min-h-14 rounded-2xl border-2 border-ink font-bold">
                  Reject
                </button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      {reviewed.length > 0 ? (
        <section className="mt-8">
          <h2 className="text-xl font-bold">Already reviewed</h2>
          <ul className="mt-3 space-y-3">
            {reviewed.map((row) => (
              <li key={row.id} className="rounded-3xl panel p-4">
                <p className="text-sm font-bold uppercase tracking-wide text-muted">{row.status === "approved" ? "Approved" : "Rejected"}</p>
                <SubmissionBody row={row} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  );
}

function Usage({ usage }: { usage: UsageReport | null }) {
  if (!usage) return <p className="mt-6 text-muted">Usage counts show up once the Cloudflare database is in use.</p>;
  const names = ["search", "quote", "add_started", "add_submitted", "add_approved", "share", "not_found"];
  return (
    <section className="panel mt-6 p-5">
      <h2 className="font-display text-2xl font-semibold">Usage</h2>
      <p className="mt-2 text-muted">Counts only. No names, photos, or addresses.</p>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <CountList title="Last 7 days" counts={usage.days7} names={names} />
        <CountList title="Last 30 days" counts={usage.days30} names={names} />
      </div>
      <h3 className="mt-6 text-lg font-semibold">Top searches, 30 days</h3>
      <QueryList rows={usage.topSearches} empty="No searches yet." />
      <h3 className="mt-6 text-lg font-semibold">Searches with no result, 30 days</h3>
      <QueryList rows={usage.zeroSearches} empty="None." />
      <h3 className="mt-6 text-lg font-semibold">Add-a-price funnel, 30 days</h3>
      <p className="mt-2">Started {usage.funnel.started} · Submitted {usage.funnel.submitted} · Approved {usage.funnel.approved} · With a photo {usage.funnel.photos}</p>
      <h3 className="mt-6 text-lg font-semibold">Human counts by day</h3>
      <p className="mt-1 text-muted">Searches, quote checks, and add-a-price starts and submissions. Bots and test runs are left out.</p>
      {usage.daily.length === 0 ? <p className="mt-2 text-muted">No human counts yet.</p> : (
        <ul className="mt-2 space-y-1">
          {usage.daily.map((day) => (
            <li key={day.day}>{day.day}: {day.search} searches · {day.quote} quote checks · {day.addStarted} started · {day.addSubmitted} submitted</li>
          ))}
        </ul>
      )}
      <h3 className="mt-6 text-lg font-semibold">Was this helpful, 30 days</h3>
      {usage.feedback.length === 0 ? <p className="mt-2 text-muted">No answers yet.</p> : (
        <ul className="mt-2 space-y-1">
          {usage.feedback.map((row) => <li key={row.page}>{row.page}: {row.yes} yes · {row.no} no</li>)}
        </ul>
      )}
      <h3 className="mt-6 text-lg font-semibold">Missing pages, 7 days</h3>
      <QueryList rows={usage.brokenLinks.map((row) => ({ query: row.path, count: row.count }))} empty="None." />
    </section>
  );
}

function CountList({ title, counts, names }: { title: string; counts: Record<string, number>; names: string[] }) {
  return (
    <div>
      <h3 className="text-lg font-semibold">{title}</h3>
      <ul className="mt-2 space-y-1">
        {names.map((name) => <li key={name}>{name.replaceAll("_", " ")}: {counts[name] ?? 0}</li>)}
      </ul>
    </div>
  );
}

function QueryList({ rows, empty }: { rows: { query: string; count: number }[]; empty: string }) {
  if (rows.length === 0) return <p className="mt-2 text-muted">{empty}</p>;
  return (
    <ul className="mt-2 space-y-1">
      {rows.map((row) => <li key={row.query}>{row.query} · {row.count}</li>)}
    </ul>
  );
}

function SubmissionBody({ row }: { row: SubmissionCard }) {
  const details = [row.model, providerLabel(row.provider), row.year ? String(row.year) : null, row.region, row.createdAt]
    .filter(Boolean)
    .join(" · ");
  return (
    <div>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-bold text-forest">{row.brand}</p>
          <p className="text-lg font-bold">{row.repair}</p>
          {details ? <p className="mt-1 text-muted">{details}</p> : null}
        </div>
        <p className="font-sans text-2xl font-bold tabular-nums">{money(row.price)}</p>
      </div>
      {row.photoOnFile ? (
        <a href={`/admin/invoice/${row.id}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/admin/invoice/${row.id}`} alt="Invoice photo submitted with this price" className="mt-3 max-h-64 w-full rounded-2xl bg-paper object-contain" />
        </a>
      ) : row.hasInvoice ? (
        <p className="mt-2 text-sm text-muted">
          {row.status === "pending" ? "The photo was deleted after 30 days without a review." : "Photo deleted after review."}
        </p>
      ) : (
        <p className="mt-2 text-sm text-muted">No invoice photo</p>
      )}
    </div>
  );
}

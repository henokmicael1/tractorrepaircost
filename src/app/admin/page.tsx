import type { Metadata } from "next";
import { headers } from "next/headers";
import { hasAdminSession } from "@/lib/admin-auth";
import { money, providerLabel } from "@/lib/format";
import { listSubmissions, type SubmissionCard } from "@/lib/submissions";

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
      <div>
        <h1 className="font-serif text-4xl leading-tight text-forest-dark">Owner review</h1>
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
  const waiting = rows.filter((row) => row.status === "pending");
  const reviewed = rows.filter((row) => row.status !== "pending");

  return (
    <div>
      <h1 className="font-serif text-4xl leading-tight text-forest-dark">Review shared prices</h1>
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

      <section className="mt-6">
        <h2 className="text-xl font-bold">{waiting.length === 0 ? "Nothing is waiting" : `${waiting.length} waiting`}</h2>
        {waiting.length === 0 ? <p className="mt-2 text-muted">When an owner shares a price, it shows up here.</p> : null}
        <ul className="mt-3 space-y-4">
          {waiting.map((row) => (
            <li key={row.id} className="rounded-3xl border border-line bg-card p-4">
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
              <li key={row.id} className="rounded-3xl border border-line bg-card p-4">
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

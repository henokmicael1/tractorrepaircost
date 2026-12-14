import type { Metadata } from "next";
import { headers } from "next/headers";
import { site } from "@/config";
import { moderator } from "@/lib/guard";
import { money, providerLabel } from "@/lib/format";
import { listSubmissions, type SubmissionCard } from "@/lib/submissions";

export const metadata: Metadata = {
  title: "Review shared prices",
  robots: { index: false, follow: false },
};

export default async function AdminPage({ searchParams }: { searchParams: Promise<{ denied?: string }> }) {
  const params = await searchParams;
  const who = await moderator(await headers());
  if (!who.ok) {
    return (
      <div>
        <h1 className="font-serif text-4xl leading-tight text-forest-dark">Owner review</h1>
        <p className="mt-3 text-lg">
          {who.reason === "notadmin"
            ? `Only the owner of ${site.name} can approve a price.`
            : `This page is for the owner of ${site.name}. It opens when Cursor confirms it is you.`}
        </p>
        {params.denied ? <p className="mt-3 font-bold">That review was not saved.</p> : null}
      </div>
    );
  }

  const rows = await listSubmissions(who.stage);
  const waiting = rows.filter((row) => row.status === "pending");
  const reviewed = rows.filter((row) => row.status !== "pending");

  return (
    <div>
      <h1 className="font-serif text-4xl leading-tight text-forest-dark">Review shared prices</h1>
      <p className="mt-3 text-lg">Approve a price to show it on the site. Reject it to leave it off.</p>
      {who.simulated ? (
        <p className="mt-4 rounded-2xl bg-gold px-4 py-3 text-base">
          Practice mode on this computer. The viewer is a sample, not a real sign-in.
        </p>
      ) : null}
      {who.stage === "preview" ? (
        <p className="mt-4 rounded-2xl bg-gold px-4 py-3 text-base">This is the preview copy. Approvals here stay off the live site.</p>
      ) : null}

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
        <p className="font-serif text-2xl">{money(row.price)}</p>
      </div>
      {row.hasInvoice ? (
        <a href={`/admin/invoice/${row.id}`}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/admin/invoice/${row.id}`} alt="Invoice photo submitted with this price" className="mt-3 max-h-64 w-full rounded-2xl bg-paper object-contain" />
        </a>
      ) : (
        <p className="mt-2 text-sm text-muted">No invoice photo</p>
      )}
    </div>
  );
}

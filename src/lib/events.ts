import { sql } from "./db";

export type SiteEvent = {
  name: "search" | "quote" | "add_started" | "add_submitted" | "add_approved" | "share" | "not_found";
  repair?: string | null;
  brand?: string | null;
  query?: string | null;
  found?: boolean | null;
  bucket?: string | null;
};

/** Counts only. No address, account, or other personal data is stored. */
export async function recordEvent(event: SiteEvent): Promise<void> {
  try {
    await sql(
      "insert into events (name, repair, brand, query, found, bucket) values ($1, $2, $3, $4, $5, $6)",
      [
        event.name,
        event.repair ?? null,
        event.brand ?? null,
        event.query ? event.query.slice(0, 80) : null,
        event.found == null ? null : event.found ? 1 : 0,
        event.bucket ?? null,
      ],
    );
  } catch {
    // The events table exists on the Cloudflare database. A local Postgres copy can skip it.
  }
}

export type UsageReport = {
  days7: Record<string, number>;
  days30: Record<string, number>;
  topSearches: { query: string; count: number }[];
  zeroSearches: { query: string; count: number }[];
  funnel: { started: number; submitted: number; approved: number; photos: number };
};

export async function usageReport(): Promise<UsageReport | null> {
  try {
    const counts = async (days: number) => {
      const rows = await sql<{ name: string; n: number | string }>(
        `select name, count(*) as n from events where created_at > datetime('now', '-${days} days') group by name`,
      );
      return Object.fromEntries(rows.map((row) => [row.name, Number(row.n)]));
    };
    const [days7, days30, top, zero, photos] = await Promise.all([
      counts(7),
      counts(30),
      sql<{ query: string; n: number | string }>(
        "select query, count(*) as n from events where name = 'search' and query is not null and created_at > datetime('now', '-30 days') group by query order by n desc limit 8",
      ),
      sql<{ query: string; n: number | string }>(
        "select query, count(*) as n from events where name = 'search' and found = 0 and query is not null and created_at > datetime('now', '-30 days') group by query order by n desc limit 8",
      ),
      sql<{ n: number | string }>(
        "select count(*) as n from events where name = 'add_submitted' and bucket = 'photo' and created_at > datetime('now', '-30 days')",
      ),
    ]);
    return {
      days7,
      days30,
      topSearches: top.map((row) => ({ query: row.query, count: Number(row.n) })),
      zeroSearches: zero.map((row) => ({ query: row.query, count: Number(row.n) })),
      funnel: {
        started: days30.add_started ?? 0,
        submitted: days30.add_submitted ?? 0,
        approved: days30.add_approved ?? 0,
        photos: Number(photos[0]?.n ?? 0),
      },
    };
  } catch {
    return null;
  }
}

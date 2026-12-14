import { headers } from "next/headers";
import { sql } from "./db";
import { skipEvent } from "./event-guard";

export { skipEvent, verifiedBotFromCf } from "./event-guard";

export type SiteEvent = {
  name: "search" | "quote" | "add_started" | "add_submitted" | "add_approved" | "share" | "not_found" | "feedback";
  repair?: string | null;
  brand?: string | null;
  query?: string | null;
  found?: boolean | null;
  bucket?: string | null;
};

async function visitorShouldSkip(): Promise<boolean> {
  try {
    const incoming = await headers();
    return skipEvent({
      userAgent: incoming.get("user-agent"),
      testHeader: incoming.get("x-trc-test"),
      verifiedBot: incoming.get("x-trc-bot") === "1",
      prefetch: Boolean(incoming.get("next-router-prefetch")) || (incoming.get("purpose") ?? "").toLowerCase() === "prefetch",
    });
  } catch {
    return false;
  }
}

/** One row per path each hour, and at most 20 missing-page rows an hour, so probes cannot fill the table. */
async function allowNotFound(path: string): Promise<boolean> {
  const recentPath = await sql<{ n: number | string }>(
    "select count(*) as n from events where name = 'not_found' and query = $1 and created_at > datetime('now', '-1 hour')",
    [path],
  );
  if (Number(recentPath[0]?.n ?? 0) > 0) return false;
  const recentAll = await sql<{ n: number | string }>(
    "select count(*) as n from events where name = 'not_found' and created_at > datetime('now', '-1 hour')",
  );
  return Number(recentAll[0]?.n ?? 0) < 20;
}

/** Counts only. No address, account, or other personal data is stored. Bots and test runs are dropped. */
export async function recordEvent(event: SiteEvent): Promise<void> {
  try {
    if (await visitorShouldSkip()) return;
    const path = event.name === "not_found" ? (event.query ?? "").slice(0, 120) : null;
    if (event.name === "not_found" && !(await allowNotFound(path ?? ""))) return;
    await sql(
      "insert into events (name, repair, brand, query, found, bucket) values ($1, $2, $3, $4, $5, $6)",
      [
        event.name,
        event.repair ?? null,
        event.brand ?? null,
        event.name === "not_found" ? path : event.query ? event.query.slice(0, 120) : null,
        event.found == null ? null : event.found ? 1 : 0,
        event.bucket ?? null,
      ],
    );
  } catch {
    // The events table exists on the Cloudflare database. A local Postgres copy can skip it.
  }
}

export type DayCount = { day: string; search: number; quote: number; addStarted: number; addSubmitted: number };
export type FeedbackRow = { page: string; yes: number; no: number };

export type UsageReport = {
  days7: Record<string, number>;
  days30: Record<string, number>;
  topSearches: { query: string; count: number }[];
  zeroSearches: { query: string; count: number }[];
  brokenLinks: { path: string; count: number }[];
  daily: DayCount[];
  feedback: FeedbackRow[];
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
    const [days7, days30, top, zero, photos, broken, dailyRows, feedbackRows] = await Promise.all([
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
      sql<{ query: string; n: number | string }>(
        "select query, count(*) as n from events where name = 'not_found' and query is not null and query != '' and created_at > datetime('now', '-7 days') group by query order by n desc limit 8",
      ),
      sql<{ day: string; name: string; n: number | string }>(
        "select date(created_at) as day, name, count(*) as n from events where name in ('search', 'quote', 'add_started', 'add_submitted') and created_at > datetime('now', '-7 days') group by day, name order by day desc",
      ),
      sql<{ query: string; bucket: string; n: number | string }>(
        "select query, bucket, count(*) as n from events where name = 'feedback' and created_at > datetime('now', '-30 days') group by query, bucket order by n desc limit 12",
      ),
    ]);
    const byDay = new Map<string, DayCount>();
    for (const row of dailyRows) {
      const current = byDay.get(row.day) ?? { day: row.day, search: 0, quote: 0, addStarted: 0, addSubmitted: 0 };
      const count = Number(row.n);
      if (row.name === "search") current.search = count;
      if (row.name === "quote") current.quote = count;
      if (row.name === "add_started") current.addStarted = count;
      if (row.name === "add_submitted") current.addSubmitted = count;
      byDay.set(row.day, current);
    }
    const feedback = new Map<string, FeedbackRow>();
    for (const row of feedbackRows) {
      const page = row.query || "page";
      const current = feedback.get(page) ?? { page, yes: 0, no: 0 };
      if (row.bucket === "yes") current.yes = Number(row.n);
      if (row.bucket === "no") current.no = Number(row.n);
      feedback.set(page, current);
    }
    return {
      days7,
      days30,
      topSearches: top.map((row) => ({ query: row.query, count: Number(row.n) })),
      zeroSearches: zero.map((row) => ({ query: row.query, count: Number(row.n) })),
      brokenLinks: broken.map((row) => ({ path: row.query, count: Number(row.n) })),
      daily: [...byDay.values()],
      feedback: [...feedback.values()],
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

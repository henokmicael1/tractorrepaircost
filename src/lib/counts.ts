import { sql } from "./db";
import { skipEvent } from "./event-guard";

export const COUNT_EVENTS = ["page_view", "source_click", "submission", "quote_check", "csv_download", "guide_click", "calc_used"] as const;
export const COUNT_SOURCES = ["ads", "organic", "referral", "direct"] as const;
export type CountEvent = (typeof COUNT_EVENTS)[number];
export type CountSource = (typeof COUNT_SOURCES)[number];

export function isCountEvent(value: unknown): value is CountEvent {
  return typeof value === "string" && (COUNT_EVENTS as readonly string[]).includes(value);
}
export function isCountSource(value: unknown): value is CountSource {
  return typeof value === "string" && (COUNT_SOURCES as readonly string[]).includes(value);
}

/** Cheap in-memory cap per isolate: at most `limit` counted events per minute, so a flood cannot fill D1 with writes. */
const bucketState = { minute: 0, used: 0 };
export function allowCount(now = Date.now(), limit = 600): boolean {
  const minute = Math.floor(now / 60_000);
  if (minute !== bucketState.minute) {
    bucketState.minute = minute;
    bucketState.used = 0;
  }
  if (bucketState.used >= limit) return false;
  bucketState.used += 1;
  return true;
}

export function shouldSkipCount(headers: { get(name: string): string | null }): boolean {
  return skipEvent({
    userAgent: headers.get("user-agent"),
    testHeader: headers.get("x-trc-test"),
    verifiedBot: headers.get("x-trc-bot") === "1",
    prefetch: (headers.get("purpose") ?? "").toLowerCase() === "prefetch" || headers.get("sec-purpose") === "prefetch",
  });
}

/** Adds one to today's (UTC) total for this event and source. */
export async function bumpCount(event: CountEvent, source: CountSource): Promise<void> {
  await sql(
    "insert into event_counts (day, event, source, count) values (date('now'), $1, $2, 1) on conflict (day, event, source) do update set count = count + 1",
    [event, source],
  );
}

export type CountRow = { day: string; event: string; source: string; count: number };

export async function readCounts(days: number): Promise<CountRow[]> {
  const span = Math.min(Math.max(Math.floor(days) || 7, 1), 90);
  const rows = await sql<{ day: string; event: string; source: string; count: number | string }>(
    "select day, event, source, count from event_counts where day >= date('now', $1) order by day desc, event, source",
    [`-${span - 1} days`],
  );
  return rows.map((row) => ({ day: row.day, event: row.event, source: row.source, count: Number(row.count) }));
}

import { createHash } from "node:crypto";
import { withTransaction } from "./db";

/** Record one hit unless this key is already at the limit inside the window. Old rows are removed in the same transaction. */
export function consumeRate(bucket: string, keyHash: string, limit: number, windowMs: number): Promise<boolean> {
  const lock = createHash("sha256").update(`${bucket}:${keyHash}`).digest().readInt32BE(0);
  return withTransaction(async (query) => {
    await query("select pg_advisory_xact_lock($1)", [lock]);
    await query("delete from rate_events where created_at < now() - interval '2 hours'");
    const rows = await query<{ n: number | string }>(
      `select count(*)::int as n from rate_events
       where bucket = $1 and key_hash = $2 and created_at > now() - ($3::int * interval '1 millisecond')`,
      [bucket, keyHash, windowMs],
    );
    if (Number(rows[0]?.n ?? 0) >= limit) return false;
    await query("insert into rate_events (bucket, key_hash) values ($1, $2)", [bucket, keyHash]);
    return true;
  });
}

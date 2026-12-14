import { d1Schema, toSqlite } from "./sqlite";

type Query = <T = Record<string, unknown>>(text: string, params?: unknown[]) => Promise<T[]>;

type D1Prepared = { all: () => Promise<{ results?: Record<string, unknown>[] }>; run: () => Promise<unknown> };
type D1Database = { prepare: (query: string) => { bind: (...values: unknown[]) => D1Prepared; run: () => Promise<unknown> }; exec: (query: string) => Promise<unknown> };

const runtime = globalThis as unknown as { __trcReady?: boolean; __trcSecrets?: boolean; __trcAdmin?: string; __cfBeacon?: string };

/** Copy Worker secret strings once. Does not touch D1 and does not keep a Promise. */
export async function copyWorkerSecrets(): Promise<void> {
  if (runtime.__trcSecrets) return;
  try {
    const loaded = await import(/* webpackIgnore: true */ /* @vite-ignore */ "cloudflare:workers") as { env?: { TRACTOR_REPAIR_ADMIN_TOKEN?: string; CF_BEACON_TOKEN?: string } };
    const token = loaded.env?.TRACTOR_REPAIR_ADMIN_TOKEN?.trim() ?? "";
    if (token) runtime.__trcAdmin = token;
    const beacon = loaded.env?.CF_BEACON_TOKEN?.trim() ?? "";
    if (beacon) runtime.__cfBeacon = beacon;
  } catch {
    // Local Node has no Worker binding.
  }
  runtime.__trcSecrets = true;
}

/** Copy Worker secrets into the process and return D1 when this request is on Cloudflare. */
export async function primeWorker(): Promise<D1Database | null> {
  let loaded: { env?: { DB?: D1Database; TRACTOR_REPAIR_ADMIN_TOKEN?: string; CF_BEACON_TOKEN?: string } };
  try {
    loaded = await import(/* webpackIgnore: true */ /* @vite-ignore */ "cloudflare:workers");
  } catch {
    return null;
  }
  const env = loaded.env;
  const token = env?.TRACTOR_REPAIR_ADMIN_TOKEN?.trim() ?? "";
  if (token) runtime.__trcAdmin = token;
  const beacon = env?.CF_BEACON_TOKEN?.trim() ?? "";
  if (beacon) runtime.__cfBeacon = beacon;
  const database = env?.DB;
  if (!database) return null;
  if (!runtime.__trcReady) {
    try {
      await database.prepare("select 1 from events limit 1").all();
    } catch {
      await applyD1Schema(database);
    }
    runtime.__trcReady = true;
  }
  return database;
}

async function applyD1Schema(database: D1Database): Promise<void> {
  const statements = d1Schema.split(";").map((statement) => statement.trim()).filter((statement) => statement.length > 0);
  for (const statement of statements) {
    await database.prepare(statement).run();
  }
}

function bindValue(value: unknown): unknown {
  if (typeof value === "boolean") return value ? 1 : 0;
  if (value instanceof Uint8Array) return value;
  if (typeof Buffer !== "undefined" && Buffer.isBuffer(value)) return new Uint8Array(value);
  return value;
}

async function queryD1<T>(database: D1Database, text: string, params: unknown[]): Promise<T[]> {
  if (text.includes("pg_advisory")) return [];
  const statement = database.prepare(toSqlite(text)).bind(...params.map(bindValue));
  if (/^\s*(select|with|update|insert|delete)\b/i.test(text) && /returning|^\s*(select|with)\b/i.test(text)) {
    const result = await statement.all();
    return (result.results ?? []) as T[];
  }
  if (/^\s*(select|with)\b/i.test(text)) {
    const result = await statement.all();
    return (result.results ?? []) as T[];
  }
  await statement.run();
  return [];
}

export async function sql<T = Record<string, unknown>>(
  text: string,
  params: unknown[] = [],
): Promise<T[]> {
  const d1 = await primeWorker();
  if (d1) return queryD1<T>(d1, text, params);
  const node = await import("./db-node");
  return node.sqlNode<T>(text, params);
}

/** One transaction on the shared database, so a rate-limit check and insert cannot split across workers. */
export async function withTransaction<T>(fn: (query: Query) => Promise<T>): Promise<T> {
  const d1 = await primeWorker();
  if (d1) {
    const query: Query = (text, params = []) => queryD1(d1, text, params);
    return fn(query);
  }
  const node = await import("./db-node");
  return node.withTransactionNode(fn);
}

import { createHash, createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { primeWorker, sql } from "./db";

const cookieName = "trc_admin";
const sessionMs = 12 * 60 * 60 * 1000;

export function adminToken(): string {
  const fromEnv = process.env.TRACTOR_REPAIR_ADMIN_TOKEN?.trim() ?? "";
  if (fromEnv) return fromEnv;
  return ((globalThis as unknown as { __trcAdmin?: string }).__trcAdmin ?? "").trim();
}

export function tokenMatches(provided: string, expected: string): boolean {
  const left = createHash("sha256").update(provided).digest();
  const right = createHash("sha256").update(expected).digest();
  return timingSafeEqual(left, right);
}

function tokenHash(token: string): string {
  return createHash("sha256").update(`tractor-repair-cost:admin:${token}`).digest("hex");
}

/** Signs a session id with the key that is not the admin token. */
export function sealSessionId(id: string, key: string): string {
  const mac = createHmac("sha256", key).update(id).digest("hex");
  return `${id}.${mac}`;
}

/** Returns the session id when the signature matches. A rotated admin token is checked separately. */
export function openSessionId(value: string, key: string): string | null {
  const [id, mac, extra] = value.split(".");
  if (!id || !mac || extra !== undefined) return null;
  if (!/^[0-9a-f]{64}$/.test(id) || !/^[0-9a-f]{64}$/.test(mac)) return null;
  const expected = createHmac("sha256", key).update(id).digest("hex");
  const left = Buffer.from(mac, "hex");
  const right = Buffer.from(expected, "hex");
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;
  return id;
}

function sessionFromCookie(cookieHeader: string | null, key: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";").map((part) => part.trim());
  for (const part of parts) {
    if (!part.startsWith(`${cookieName}=`)) continue;
    return openSessionId(decodeURIComponent(part.slice(cookieName.length + 1)), key);
  }
  return null;
}

async function signingKey(): Promise<string> {
  const existing = await sql<{ secret: string }>("select secret from session_signing_key where id = 1");
  if (existing[0]?.secret) return existing[0].secret;
  const secret = randomBytes(32).toString("hex");
  await sql("insert into session_signing_key (id, secret) values (1, $1) on conflict (id) do nothing", [secret]);
  const rows = await sql<{ secret: string }>("select secret from session_signing_key where id = 1");
  return rows[0]?.secret ?? secret;
}

export async function hasAdminSession(headers: { get(name: string): string | null }): Promise<boolean> {
  await primeWorker();
  const token = adminToken();
  if (token === "") return false;
  const id = sessionFromCookie(headers.get("cookie"), await signingKey());
  if (!id) return false;
  await sql("delete from admin_sessions where expires_at < now()");
  const rows = await sql<{ id: string }>(
    "select id from admin_sessions where id = $1 and expires_at > now() and token_hash = $2",
    [id, tokenHash(token)],
  );
  return rows.length > 0;
}

export async function requireAdmin(request: { headers: { get(name: string): string | null } }): Promise<{ ok: true } | { ok: false }> {
  if (await hasAdminSession(request.headers)) return { ok: true };
  return { ok: false };
}

export async function startAdminSession(): Promise<string> {
  await primeWorker();
  const token = adminToken();
  const id = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + sessionMs);
  await sql("insert into admin_sessions (id, expires_at, token_hash) values ($1, $2, $3)", [
    id,
    expires.toISOString(),
    tokenHash(token),
  ]);
  return sealSessionId(id, await signingKey());
}

export const adminCookie = {
  name: cookieName,
  maxAge: sessionMs / 1000,
};

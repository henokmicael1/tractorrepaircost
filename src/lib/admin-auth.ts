import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { sql } from "./db";

const cookieName = "trc_admin";

export function adminToken(): string {
  return process.env.TRACTOR_REPAIR_ADMIN_TOKEN?.trim() ?? "";
}

export function tokenMatches(provided: string, expected: string): boolean {
  const left = createHash("sha256").update(provided).digest();
  const right = createHash("sha256").update(expected).digest();
  return timingSafeEqual(left, right);
}

function sessionId(cookieHeader: string | null): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";").map((part) => part.trim());
  for (const part of parts) {
    if (!part.startsWith(`${cookieName}=`)) continue;
    const value = part.slice(cookieName.length + 1);
    return /^[0-9a-f]{64}$/.test(value) ? value : null;
  }
  return null;
}

export async function hasAdminSession(headers: { get(name: string): string | null }): Promise<boolean> {
  const id = sessionId(headers.get("cookie"));
  if (!id) return false;
  await sql("delete from admin_sessions where expires_at < now()");
  const rows = await sql<{ id: string }>("select id from admin_sessions where id = $1 and expires_at > now()", [id]);
  return rows.length > 0;
}

export async function requireAdmin(request: { headers: { get(name: string): string | null } }): Promise<{ ok: true } | { ok: false }> {
  if (await hasAdminSession(request.headers)) return { ok: true };
  return { ok: false };
}

export async function startAdminSession(): Promise<string> {
  const id = randomBytes(32).toString("hex");
  const expires = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
  await sql("insert into admin_sessions (id, expires_at) values ($1, $2)", [id, expires.toISOString()]);
  return id;
}

export const adminCookie = {
  name: cookieName,
  maxAge: 14 * 24 * 60 * 60,
};

const loginHits = new Map<string, number[]>();

export function allowLogin(ip: string): boolean {
  const now = Date.now();
  const recent = (loginHits.get(ip) ?? []).filter((time) => now - time < 15 * 60 * 1000);
  if (recent.length >= 8) {
    loginHits.set(ip, recent);
    return false;
  }
  recent.push(now);
  loginHits.set(ip, recent);
  return true;
}

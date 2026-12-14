import { getIdentity, requireTeamRole, type IdentityRequest } from "../../cursor/identity";
import type { DataStage } from "./stage";

export type Moderator =
  | { ok: true; stage: DataStage; simulated: boolean }
  | { ok: false; reason: "signedout" | "notadmin" };

export async function moderator(request: IdentityRequest): Promise<Moderator> {
  const identity = await getIdentity(request);
  if (!identity.verified || identity.kind !== "person") return { ok: false, reason: "signedout" };
  if (identity.appVisibility === "team") {
    const admin = requireTeamRole(identity, ["admin"]);
    if (admin instanceof Response) return { ok: false, reason: "notadmin" };
  }
  return {
    ok: true,
    stage: identity.stage === "preview" ? "preview" : "production",
    simulated: identity.simulated,
  };
}

/**
 * Allows same-origin and bare navigation. When the browser omits Sec-Fetch-Site,
 * a missing or null Origin is refused. Do not compare Origin to Host: the host
 * header is the platform address, not the public site.
 */
export function sameOriginWrite(headers: { get(name: string): string | null }): boolean {
  const site = headers.get("sec-fetch-site");
  if (site === "same-origin" || site === "none") return true;
  if (site) return false;
  const origin = headers.get("origin");
  return Boolean(origin) && origin !== "null";
}

const hits = new Map<string, number[]>();

export function allowSubmission(ip: string): boolean {
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((time) => now - time < 60 * 60 * 1000);
  if (recent.length >= 8) {
    hits.set(ip, recent);
    return false;
  }
  recent.push(now);
  hits.set(ip, recent);
  return true;
}

export function clientIp(headers: { get(name: string): string | null }): string {
  const forwarded = headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "";
  const value = forwarded || headers.get("x-real-ip")?.trim() || "unknown";
  return value.slice(0, 64);
}

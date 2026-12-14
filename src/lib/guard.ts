import { createHash } from "node:crypto";
import { isIP } from "node:net";
import { getIdentity, requireTeamRole, type IdentityRequest } from "../../cursor/identity";
import { consumeRate } from "./rate-limit";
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

type HeaderBag = { get(name: string): string | null };

const fallbackKey = createHash("sha256").update("tractor-repair-cost:rate:untrusted").digest("hex");

/**
 * The platform proxy appends the peer it accepted as the last entry of
 * X-Forwarded-For. A visitor can prepend other entries, and can send X-Real-IP,
 * which this proxy does not replace. Only that last entry counts, and only when
 * it is a single IP address. Anything else shares one hashed fallback, so a
 * missing or forged header cannot open a fresh limit.
 */
export function trustedProxyAddress(headers: HeaderBag): string | null {
  const forwarded = headers.get("x-forwarded-for");
  if (!forwarded) return null;
  const parts = forwarded.split(",").map((part) => part.trim()).filter((part) => part !== "");
  const added = parts[parts.length - 1] ?? "";
  if (added.length > 64 || isIP(added) === 0) return null;
  return added.includes(":") ? added.toLowerCase() : added;
}

/** A hash of the trusted address, or one shared hash when that address is absent. The raw address is not stored. */
export function clientKey(headers: HeaderBag): string {
  const address = trustedProxyAddress(headers);
  if (!address) return fallbackKey;
  return createHash("sha256").update(`tractor-repair-cost:rate:${address}`).digest("hex");
}

/** Eight price submissions an hour, counted in Postgres so every worker shares the limit. */
export function allowSubmission(headers: HeaderBag): Promise<boolean> {
  return consumeRate("submission", clientKey(headers), 8, 60 * 60 * 1000);
}

/** Eight admin sign-in attempts per 15 minutes, counted in the same shared store. */
export function allowLogin(headers: HeaderBag): Promise<boolean> {
  return consumeRate("admin-login", clientKey(headers), 8, 15 * 60 * 1000);
}

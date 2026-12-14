import { headers } from "next/headers";
import { getIdentity } from "../../cursor/identity";

export type DataStage = "production" | "preview";

/** Preview traffic stays in its own rows so it never changes the live prices. Public pages skip identity so they never touch the JWKS fetch. */
export async function requestStage(): Promise<DataStage> {
  try {
    const headerList = await headers();
    if (!headerList.get("x-cursor-identity-v2") && !headerList.get("x-cursor-identity")) return "production";
    const identity = await getIdentity(headerList);
    if (identity.verified && identity.stage === "preview") return "preview";
  } catch {
    return "production";
  }
  return "production";
}

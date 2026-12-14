import { cache } from "react";
import { headers } from "next/headers";
import { getIdentity } from "../../cursor/identity";

export type DataStage = "production" | "preview";

/** Preview traffic stays in its own rows so it never changes the live prices. */
export const requestStage = cache(async (): Promise<DataStage> => {
  const headerList = await headers();
  const identity = await getIdentity(headerList);
  if (identity.verified && identity.stage === "preview") return "preview";
  return "production";
});

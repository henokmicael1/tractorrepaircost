import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { isStagingHost, verifiedBotFromCf } from "@/lib/event-guard";

type RequestWithCf = NextRequest & { cf?: { botManagement?: { verifiedBot?: boolean }; verifiedBotCategory?: string } };

export function middleware(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0] ?? "";
  if (host === "www.tractorrepaircost.com") {
    const url = request.nextUrl.clone();
    url.protocol = "https:";
    url.hostname = "tractorrepaircost.com";
    return NextResponse.redirect(url, 301);
  }
  const headers = new Headers(request.headers);
  headers.set("x-trc-path", request.nextUrl.pathname.slice(0, 120));
  if (verifiedBotFromCf((request as RequestWithCf).cf)) headers.set("x-trc-bot", "1");
  const response = NextResponse.next({ request: { headers } });
  // Staging lives on workers.dev: keep it out of search results.
  if (isStagingHost(host)) response.headers.set("X-Robots-Tag", "noindex, nofollow");
  return response;
}

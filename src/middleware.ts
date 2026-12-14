import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

export function middleware(request: NextRequest) {
  const host = request.headers.get("host")?.split(":")[0] ?? "";
  if (host === "www.tractorrepaircost.com") {
    const url = request.nextUrl.clone();
    url.protocol = "https:";
    url.hostname = "tractorrepaircost.com";
    return NextResponse.redirect(url, 301);
  }
  return NextResponse.next();
}

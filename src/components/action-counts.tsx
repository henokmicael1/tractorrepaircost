"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";

const KEY = "trc_src";
const SOURCES = ["ads", "organic", "referral", "direct"];
type Source = (typeof SOURCES)[number];

function hostOf(url: string): string {
  try {
    return new URL(url).hostname.toLowerCase().replace(/^www\./, "");
  } catch {
    return "";
  }
}

/** Where this visit started. Kept in sessionStorage only (this tab, until it closes). No cookie, no id. */
function visitSource(): Source {
  const params = new URLSearchParams(window.location.search);
  const fromAd = Boolean(params.get("gclid") || params.get("gbraid") || params.get("wbraid")) ||
    ((params.get("utm_source") ?? "").toLowerCase() === "google" && (params.get("utm_medium") ?? "").toLowerCase() === "cpc");
  let saved: string | null = null;
  try {
    saved = sessionStorage.getItem(KEY);
  } catch {
    saved = null;
  }
  let source: Source;
  if (fromAd) source = "ads";
  else if (saved && SOURCES.includes(saved)) return saved as Source;
  else {
    const ref = document.referrer ? hostOf(document.referrer) : "";
    const own = window.location.hostname.toLowerCase().replace(/^www\./, "");
    if (!ref || ref === own) source = "direct";
    else if (/(^|\.)google\.[a-z.]+$/.test(ref)) source = "organic";
    else source = "referral";
  }
  try {
    sessionStorage.setItem(KEY, source);
  } catch {
    // Storage blocked: still count this page with the source we found.
  }
  return source;
}

/** Count one action ("calc_used" etc.). Same rules as page counts: no id, bots and test browsers skipped. */
export function sendCount(event: string) {
  send(event);
}

function send(event: string) {
  try {
    if (navigator.webdriver) return;
    const body = JSON.stringify({ e: event, s: visitSource() });
    if (navigator.sendBeacon && navigator.sendBeacon("/api/e", new Blob([body], { type: "text/plain" }))) return;
    void fetch("/api/e", { method: "POST", body, keepalive: true, headers: { "content-type": "text/plain" } }).catch(() => undefined);
  } catch {
    // Never break the page.
  }
}

const REPAIR_PATH = /^\/repairs\/[a-z0-9-]+\/?$/;

export function ActionCounts() {
  const pathname = usePathname() ?? "";
  const search = useSearchParams();
  const query = search?.toString() ?? "";

  useEffect(() => {
    if (pathname.startsWith("/admin")) return;
    visitSource();
    send("page_view");
    if (pathname === "/add/thanks") send("submission");
    if (pathname === "/check") {
      const params = new URLSearchParams(query);
      if (params.get("repair") && params.get("quote") && document.querySelector('[data-testid="verdict"]')) send("quote_check");
    }
  }, [pathname, query]);

  useEffect(() => {
    function onClick(event: MouseEvent) {
      const target = event.target as Element | null;
      const link = target?.closest?.("a");
      if (!link) return;
      const href = link.getAttribute("href") ?? "";
      if (!href) return;
      let url: URL;
      try {
        url = new URL(href, window.location.href);
      } catch {
        return;
      }
      if (url.pathname === "/data/tractor-repair-prices.csv") {
        send("csv_download");
        return;
      }
      if (url.origin !== window.location.origin) {
        if (/^https?:$/.test(url.protocol) && !/(^|\.)tractordata\.com$/.test(url.hostname)) send("source_click");
        return;
      }
      if (!window.location.pathname.startsWith("/guides/")) return;
      const parts = url.pathname.split("/").filter(Boolean);
      const toRepair = REPAIR_PATH.test(url.pathname) || (parts.length === 2 && !url.pathname.startsWith("/guides/") && !url.pathname.startsWith("/admin") && parts[1] !== "model" && parts[1] !== "models");
      if (toRepair) send("guide_click");
    }
    document.addEventListener("click", onClick, { capture: true });
    return () => document.removeEventListener("click", onClick, { capture: true });
  }, []);

  return null;
}

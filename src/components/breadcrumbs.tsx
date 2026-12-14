import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { siteOrigin } from "@/config";
import { crumbList, jsonLd } from "@/lib/seo";

export type Crumb = { href?: string; label: string };

/** Visible breadcrumb trail plus matching BreadcrumbList markup. The last crumb is the current page. */
export function Breadcrumbs({ crumbs, extra = [], tone = "light" }: { crumbs: Crumb[]; extra?: object[]; tone?: "light" | "dark" }) {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd([crumbList(siteOrigin, crumbs), ...extra]) }} />
      <nav aria-label="Breadcrumb" className={"flex flex-wrap items-center gap-1 text-[14px] " + (tone === "dark" ? "text-[var(--on-ink)]" : "text-n-600")}>
        {crumbs.map((crumb, index) => (
          <span key={crumb.label} className="inline-flex items-center gap-1">
            {index > 0 ? <ChevronRight className="size-3.5" aria-hidden /> : null}
            {crumb.href && index < crumbs.length - 1 ? (
              <Link className={"inline-flex min-h-11 items-center no-underline hover:underline " + (tone === "dark" ? "text-[var(--on-ink)]" : "")} href={crumb.href}>{crumb.label}</Link>
            ) : (
              <span className="inline-flex min-h-11 items-center" aria-current="page">{crumb.label}</span>
            )}
          </span>
        ))}
      </nav>
    </>
  );
}

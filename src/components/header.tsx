"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { site } from "@/config";

const links = [
  { href: "/", label: "Prices" },
  { href: "/check", label: "Check quote" },
  { href: "/share", label: "Share" },
];

export function Header() {
  const pathname = usePathname();
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-paper/95 backdrop-blur">
      <div className="flex items-center gap-2 px-4 py-3">
        <TractorMark />
        <p className="text-lg font-bold tracking-tight">{site.name}</p>
      </div>
      <nav aria-label="Main" className="grid grid-cols-3">
        {links.map((link) => {
          const active = link.href === "/" ? pathname === "/" || pathname.split("/").length === 3 : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-12 items-center justify-center border-b-4 text-center text-base font-bold ${
                active ? "border-forest text-forest" : "border-transparent text-muted"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}

function TractorMark() {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" className="size-9 shrink-0">
      <rect width="64" height="64" rx="14" fill="#14663a" />
      <circle cx="18" cy="46" r="10" fill="#f3efe4" />
      <circle cx="18" cy="46" r="4" fill="#14663a" />
      <circle cx="46" cy="44" r="7" fill="#f3efe4" />
      <circle cx="46" cy="44" r="2.6" fill="#14663a" />
      <path d="M8 40h24l6-14h14v14" stroke="#f3efe4" strokeWidth="4" strokeLinejoin="round" />
      <rect x="30" y="20" width="10" height="8" rx="1.5" fill="#e2b43a" />
    </svg>
  );
}

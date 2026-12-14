import Link from "next/link";
import type { ReactNode } from "react";

const buttonBase =
  "inline-flex min-h-[52px] items-center justify-center gap-2 rounded-[12px] px-5 text-[18px] font-semibold leading-6 transition-colors duration-150 ease-out";

export function ButtonLink({
  href,
  children,
  variant = "primary",
  className = "",
}: {
  href: string;
  children: ReactNode;
  variant?: "primary" | "secondary" | "tertiary";
  className?: string;
}) {
  const styles =
    variant === "primary"
      ? "bg-rust text-white hover:bg-rust-dark w-full sm:w-auto"
      : variant === "secondary"
        ? "border-2 border-line-strong bg-card text-ink hover:bg-soil w-full sm:w-auto"
        : "min-h-12 w-auto px-0 text-field underline decoration-2";
  return (
    <Link href={href} className={`${buttonBase} ${styles} ${className}`}>
      {children}
    </Link>
  );
}

export function Chip({ children, tone = "soil" }: { children: ReactNode; tone?: "paid" | "quoted" | "verified" | "soil" | "early" }) {
  const styles = {
    paid: "bg-field-tint text-field-dark",
    quoted: "bg-blue-tint text-blue-text",
    verified: "bg-field text-white",
    soil: "bg-soil text-ink",
    early: "bg-amber-tint text-amber-text",
  }[tone];
  return <span className={`inline-flex min-h-8 items-center gap-1 rounded-[8px] px-2.5 py-1 text-[16px] leading-5 ${styles}`}>{children}</span>;
}

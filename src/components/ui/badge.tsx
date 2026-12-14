import { cn } from "@/lib/utils";

const styles = {
  paid: "bg-ink text-white",
  quoted: "border border-n-500 bg-white text-n-700",
  neutral: "bg-n-100 text-n-700",
  early: "bg-[var(--warn-bg)] text-[var(--warn)]",
  typical: "bg-[var(--ok-bg)] text-[var(--ok)]",
  thin: "bg-n-100 text-n-600",
  below: "bg-[var(--warn-bg)] text-[var(--warn)]",
  within: "bg-[var(--ok-bg)] text-[var(--ok)]",
  above: "bg-[var(--signal-50)] text-signal-600",
} as const;

export function Badge({ tone, className, children }: { tone: keyof typeof styles; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex h-6 items-center gap-1 rounded-[4px] px-2 text-[12px] font-semibold tracking-[0.04em] uppercase", styles[tone], className)}>
      {children}
    </span>
  );
}

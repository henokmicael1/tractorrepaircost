"use client";

import * as Dialog from "@radix-ui/react-dialog";
import * as Popover from "@radix-ui/react-popover";
import * as TooltipPrimitive from "@radix-ui/react-tooltip";
import { cn } from "@/lib/utils";

export function TooltipProvider({ children }: { children: React.ReactNode }) {
  return <TooltipPrimitive.Provider delayDuration={200}>{children}</TooltipPrimitive.Provider>;
}

export function Tip({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <TooltipPrimitive.Root>
      <TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger>
      <TooltipPrimitive.Portal>
        <TooltipPrimitive.Content className="z-50 rounded-[4px] bg-ink px-2 py-1 text-[14px] text-white shadow-[0_8px_24px_rgba(16,22,28,0.16)]">
          {label}
        </TooltipPrimitive.Content>
      </TooltipPrimitive.Portal>
    </TooltipPrimitive.Root>
  );
}

export const Pop = Popover;

export function Sheet({
  open,
  onOpenChange,
  title,
  children,
  side = "right",
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: React.ReactNode;
  side?: "right" | "bottom";
}) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[rgba(16,22,28,0.5)]" />
        <Dialog.Content
          className={cn(
            "fixed z-50 bg-white shadow-[0_8px_24px_rgba(16,22,28,0.16)] outline-none",
            side === "right" ? "inset-y-0 right-0 w-[88vw] max-w-[360px]" : "inset-x-0 bottom-0 max-h-[80vh] overflow-auto rounded-t-[6px]",
          )}
        >
          <div className="flex h-16 items-center justify-between border-b border-n-200 px-4">
            <Dialog.Title className="font-display text-[18px] font-extrabold tracking-[0.04em] uppercase">{title}</Dialog.Title>
            <Dialog.Close className="inline-flex size-11 items-center justify-center text-[20px]" aria-label="Close">×</Dialog.Close>
          </div>
          {children}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

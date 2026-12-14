"use client";

import * as AccordionPrimitive from "@radix-ui/react-accordion";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function Accordion({ children, className, defaultValue = [] }: { children: React.ReactNode; className?: string; defaultValue?: string[] }) {
  return <AccordionPrimitive.Root type="multiple" defaultValue={defaultValue} className={cn("border-y border-n-200", className)}>{children}</AccordionPrimitive.Root>;
}

export function AccordionItem({ value, title, children }: { value: string; title: string; children: React.ReactNode }) {
  return (
    <AccordionPrimitive.Item value={value} className="border-b border-n-200 last:border-b-0">
      <AccordionPrimitive.Header>
        <AccordionPrimitive.Trigger className="flex h-14 w-full items-center justify-between gap-3 text-left text-[16px] font-semibold">
          {title}
          <ChevronDown className="size-5 shrink-0 transition-transform [[data-state=open]_&]:rotate-180" aria-hidden />
        </AccordionPrimitive.Trigger>
      </AccordionPrimitive.Header>
      <AccordionPrimitive.Content className="pb-4 text-[16px] leading-6">{children}</AccordionPrimitive.Content>
    </AccordionPrimitive.Item>
  );
}

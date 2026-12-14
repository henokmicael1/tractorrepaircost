"use client";

import * as SelectPrimitive from "@radix-ui/react-select";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export function SelectField({
  name,
  label,
  value,
  onValueChange,
  placeholder,
  options,
  id,
}: {
  name?: string;
  label?: string;
  value: string;
  onValueChange: (value: string) => void;
  placeholder: string;
  options: { value: string; label: string }[];
  id?: string;
}) {
  return (
    <div className="grid min-w-0 gap-1.5">
      {label ? <label htmlFor={id} className="text-[15px] font-medium text-n-900">{label}</label> : null}
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <SelectPrimitive.Root value={value || undefined} onValueChange={onValueChange}>
        <SelectPrimitive.Trigger
          id={id}
          aria-label={label || placeholder}
          className="flex h-12 w-full min-w-0 items-center justify-between gap-2 rounded-[4px] border border-n-300 bg-white px-3 text-left text-[15px] font-medium text-n-900 data-[placeholder]:text-n-500 sm:h-10"
        >
          <SelectPrimitive.Value placeholder={placeholder} />
          <SelectPrimitive.Icon asChild>
            <ChevronDown className="size-4 shrink-0 text-n-600" aria-hidden />
          </SelectPrimitive.Icon>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={4}
            className="z-50 max-h-80 w-[var(--radix-select-trigger-width)] overflow-hidden rounded-[6px] border border-n-200 bg-white shadow-[0_8px_24px_rgba(16,22,28,0.16)]"
          >
            <SelectPrimitive.Viewport className="p-1">
              {options.map((option) => (
                <SelectPrimitive.Item
                  key={option.value}
                  value={option.value}
                  className="flex h-10 cursor-pointer items-center justify-between gap-3 rounded-[4px] px-3 text-[15px] font-medium outline-none data-[highlighted]:bg-n-50"
                >
                  <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
                  <SelectPrimitive.ItemIndicator>
                    <Check className="size-4 text-brand-700" aria-hidden />
                  </SelectPrimitive.ItemIndicator>
                </SelectPrimitive.Item>
              ))}
            </SelectPrimitive.Viewport>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
    </div>
  );
}

export function segmentClass(active: boolean) {
  return cn(
    "inline-flex h-10 min-h-11 flex-1 items-center justify-center px-3 text-[14px] font-semibold sm:min-h-10",
    active ? "bg-ink text-white" : "bg-white text-n-900",
  );
}

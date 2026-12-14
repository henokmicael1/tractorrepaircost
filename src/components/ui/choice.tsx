"use client";

import * as CheckboxPrimitive from "@radix-ui/react-checkbox";
import * as ToggleGroupPrimitive from "@radix-ui/react-toggle-group";
import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function CheckboxField({
  checked,
  onCheckedChange,
  label,
  name,
  value = "yes",
}: {
  checked: boolean;
  onCheckedChange: (checked: boolean) => void;
  label: string;
  name?: string;
  value?: string;
}) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-[15px] text-n-900">
      {name ? <input type="hidden" name={name} value={checked ? value : ""} /> : null}
      <CheckboxPrimitive.Root
        checked={checked}
        onCheckedChange={(next) => onCheckedChange(next === true)}
        className="flex size-5 items-center justify-center rounded-[4px] border-2 border-n-600 bg-white data-[state=checked]:border-brand-700 data-[state=checked]:bg-brand-700"
      >
        <CheckboxPrimitive.Indicator>
          <Check className="size-3.5 text-white" strokeWidth={3} aria-hidden />
        </CheckboxPrimitive.Indicator>
      </CheckboxPrimitive.Root>
      {label}
    </label>
  );
}

export function Segmented({
  name,
  value,
  onValueChange,
  options,
  label,
}: {
  name?: string;
  value: string;
  onValueChange: (value: string) => void;
  options: { value: string; label: string }[];
  label: string;
}) {
  return (
    <div className="grid gap-1.5">
      <span className="text-[15px] font-medium">{label}</span>
      {name ? <input type="hidden" name={name} value={value} /> : null}
      <ToggleGroupPrimitive.Root
        type="single"
        value={value}
        onValueChange={(next) => { if (next) onValueChange(next); }}
        aria-label={label}
        className="flex w-full overflow-hidden rounded-[4px] border border-n-300"
      >
        {options.map((option) => (
          <ToggleGroupPrimitive.Item
            key={option.value}
            value={option.value}
            className={cn(
              "flex h-12 min-w-0 flex-1 items-center justify-center border-r border-n-300 px-2 text-center text-[15px] font-semibold last:border-r-0 data-[state=on]:bg-ink data-[state=on]:text-white",
            )}
          >
            {option.label}
          </ToggleGroupPrimitive.Item>
        ))}
      </ToggleGroupPrimitive.Root>
    </div>
  );
}

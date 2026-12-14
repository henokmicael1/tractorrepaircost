import { cn } from "@/lib/utils";

export function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "h-12 w-full rounded-[4px] border border-n-300 bg-white px-3 text-[16px] text-n-900 placeholder:text-n-500 sm:h-10",
        className,
      )}
      {...props}
    />
  );
}

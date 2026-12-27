import * as React from "react";
import { cn } from "../../lib/cn";

/** Accessible toggle implemented natively (role="switch") - no Radix needed. */
export const Switch = React.forwardRef<
  HTMLButtonElement,
  { checked: boolean; onCheckedChange: (v: boolean) => void } & Omit<
    React.ButtonHTMLAttributes<HTMLButtonElement>,
    "onChange"
  >
>(({ checked, onCheckedChange, className, ...props }, ref) => (
  <button
    ref={ref}
    type="button"
    role="switch"
    aria-checked={checked}
    onClick={() => onCheckedChange(!checked)}
    className={cn(
      "inline-flex h-6 w-11 shrink-0 items-center rounded-full border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-400",
      checked ? "border-sky-400 bg-sky-500" : "border-slate-600 bg-slate-800",
      className,
    )}
    {...props}
  >
    <span
      className={cn(
        "mx-0.5 h-4.5 w-4.5 h-[18px] w-[18px] rounded-full bg-white transition-transform",
        checked ? "translate-x-[22px]" : "translate-x-0",
      )}
    />
  </button>
));
Switch.displayName = "Switch";

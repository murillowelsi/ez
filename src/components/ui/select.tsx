import type { ReactNode } from "react";

import { GlassSelect } from "@/components/liquid-glass/glass-select";
import { cn } from "@/lib/utils";

export interface SelectOption<T extends string = string> {
  value: T;
  label: ReactNode;
  disabled?: boolean;
}

interface SelectProps<T extends string> {
  /** Name for screen readers. The visible label is the form's own */
  label: string;
  options: SelectOption<T>[];
  /** "" or undefined: nothing chosen yet, the placeholder shows */
  value?: T | "";
  onValueChange: (value: T) => void;
  placeholder?: string;
  disabled?: boolean;
  /** 40px, for a row of small controls; 48px otherwise, like the fields */
  compact?: boolean;
  /** Placement and width */
  className?: string;
}

/** The library's select, sized like the app's fields: its list grows out of the button as one piece of glass */
export function Select<T extends string>({ label, options, value, onValueChange, placeholder, disabled, compact, className }: SelectProps<T>) {
  return (
    // vaul: a finger on the list scrolls it, it does not drag the sheet
    <div data-vaul-no-drag="" className={cn("w-full min-w-0", className)}>
      <GlassSelect
        label={<span className="sr-only">{label}</span>}
        options={options}
        value={value || null}
        onValueChange={(next) => next !== null && onValueChange(next as T)}
        placeholder={placeholder}
        disabled={disabled}
        className={cn("!w-full !gap-0 [&_button]:!bg-(--glass-tint) [&_button]:gap-2 [&_button>span]:truncate", compact && "[&_button]:!h-10 [&_button]:!pl-4 [&_button]:!pr-3 [&_button]:!text-sm")}
      />
    </div>
  );
}

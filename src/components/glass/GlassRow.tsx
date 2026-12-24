import type { ButtonHTMLAttributes, ReactNode } from "react";
import { GlassButton } from "@/components/liquid-glass";
import { useGlassUI } from "@/hooks/use-glass-ui";
import { cn } from "@/lib/utils";

type Props = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  children: ReactNode;
  /** The option in use: gold edge */
  selected?: boolean;
};

/** A full-width option in a sheet or list. Phones: the kit's glass; wider screens: a bordered row. */
export function GlassRow({ children, className, selected, ...props }: Props) {
  const glass = useGlassUI();

  if (!glass) {
    return (
      <button
        type="button"
        className={cn(
          "flex w-full items-center gap-3 rounded-xl border bg-card p-4 text-left text-sm font-medium transition-colors hover:bg-muted disabled:opacity-50",
          selected && "border-primary",
          className
        )}
        {...props}
      >
        {children}
      </button>
    );
  }

  return (
    <GlassButton
      {...(props as Record<string, unknown>)}
      tint={1}
      // Still under the pointer: a row that grows is cut by its list and runs into the next one. It lights up instead
      swell={false}
      data-glass-still=""
      className={cn(
        "relative !h-auto min-h-12 w-full !justify-start rounded-3xl !px-4 !py-3 text-left !font-medium !whitespace-normal [&>span]:min-w-0 [&>span]:flex-1",
        "after:pointer-events-none after:absolute after:inset-0 after:rounded-[inherit] after:transition-colors hover:after:bg-foreground/5 active:after:bg-foreground/10",
        // Drawn over the glass, which clears the shadow (and ring) of the button itself, and inside it, so no list cuts it
        selected && "after:ring-2 after:ring-primary after:ring-inset",
        className
      )}
    >
      <span className="flex w-full min-w-0 items-center gap-3">{children}</span>
    </GlassButton>
  );
}

import type { ReactNode, Ref } from "react";
import { GlassButton } from "@/components/liquid-glass";
import { Button as PlainButton, type ButtonProps } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * The kit's glass button behind the same props as `ui/button`, so a screen moves over by changing
 * one import. Borderless text actions (ghost, link) stay plain: glass would turn them into pills.
 */
export function Button({ variant = "default", size = "default", className, type, asChild, children, ...props }: ButtonProps & { ref?: Ref<HTMLButtonElement> }) {
  if (variant === "link" || (variant === "ghost" && size !== "icon")) {
    return (
      <PlainButton variant={variant} size={size} className={className} type={type} asChild={asChild} {...props}>
        {children}
      </PlainButton>
    );
  }
  const solid = variant === "default" || variant === "destructive";

  return (
    <GlassButton
      {...(props as Record<string, unknown>)}
      // A native button submits its form unless told otherwise
      type={type ?? "submit"}
      asChild={asChild}
      material={solid ? "tinted" : "clear"}
      size={size === "sm" ? "sm" : size === "lg" ? "lg" : "md"}
      className={cn(
        variant === "default" && "bg-primary text-primary-foreground",
        variant === "destructive" && "bg-destructive text-destructive-foreground",
        size === "icon" && "w-10 !px-0",
        className
      )}
    >
      {children as ReactNode}
    </GlassButton>
  );
}

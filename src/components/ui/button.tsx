import * as React from "react"
import { Slot } from "@radix-ui/react-slot"
import { cva, type VariantProps } from "class-variance-authority"

import { cn } from "@/lib/utils"
import { GlassButton } from "@/components/liquid-glass/glass-button"
import { useGlassUI } from "@/hooks/use-glass-ui"

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-medium ring-offset-background transition-colors focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90",
        destructive:
          "bg-destructive text-destructive-foreground hover:bg-destructive/90",
        outline:
          "border border-input bg-background hover:bg-accent hover:text-accent-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        ghost: "hover:bg-accent hover:text-accent-foreground",
        link: "text-primary underline-offset-4 hover:underline",
      },
      size: {
        default: "h-10 px-4 py-2",
        sm: "h-9 rounded-md px-3",
        lg: "h-11 rounded-md px-8",
        icon: "h-10 w-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : "button"
    const glass = useGlassUI()

    // Phones: the kit's glass. Text links stay text, and buttons sized by their content stay plain.
    if (glass && variant !== "link" && !asChild && !className?.includes("h-auto")) {
      const solid = !variant || variant === "default" || variant === "destructive"
      const { type, children, ...rest } = props
      return (
        <GlassButton
          {...(rest as Record<string, unknown>)}
          ref={ref}
          // A native button submits its form unless told otherwise
          type={type ?? "submit"}
          material={solid ? "tinted" : "clear"}
          tint={1}
          size={size === "sm" ? "sm" : size === "lg" ? "lg" : "md"}
          className={cn(
            (!variant || variant === "default") && "bg-primary text-primary-foreground",
            variant === "destructive" && "bg-destructive text-destructive-foreground",
            size === "icon" && "w-10 !px-0",
            className,
            // The glass sizes come later in the stylesheet: keep the caller's own height and width
            className?.split(" ").filter((c) => /^(h|w)-/.test(c)).map((c) => `!${c}`)
          )}
        >
          {children}
        </GlassButton>
      )
    }
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    )
  }
)
Button.displayName = "Button"

export { Button, buttonVariants }

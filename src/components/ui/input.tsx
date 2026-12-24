import * as React from "react"

import { cn } from "@/lib/utils"
import { GlassInput } from "@/components/liquid-glass/glass-input"
import { useGlassUI } from "@/hooks/use-glass-ui"

// Classes that place the field go on the glass; the rest go on the input inside it
const PLACEMENT = /^(!?(w|min-w|max-w|flex|grow|shrink|basis|m|mx|my|mt|mb|ml|mr|col|row|self|order)-|flex$|hidden$|grow$|shrink$)/
// Types the glass field does not draw
const PLAIN = ["file", "checkbox", "radio", "range", "hidden", "color"]

const Input = React.forwardRef<HTMLInputElement, React.ComponentProps<"input">>(
  ({ className, type, ...props }, ref) => {
    const glass = useGlassUI()

    // Number cells in a dense row stay flat: a glass drop in each one buries the table
    if (glass && !PLAIN.includes(type ?? "") && !/tabular-nums|border-0/.test(className ?? "")) {
      const all = (className ?? "").split(" ").filter(Boolean)
      const outer = all.filter((c) => PLACEMENT.test(c))
      const inner = all.filter((c) => !PLACEMENT.test(c) && /^!?(p|pl|pr|px|text|font|tabular|uppercase)/.test(c))
      // Room left for an icon: the glass already pads 18px of it
      if (inner.some((c) => /^pl-(8|9|10|11)$/.test(c))) inner.push("!pl-6")
      const { size: _size, ...rest } = props
      return (
        <GlassInput
          {...(rest as Record<string, unknown>)}
          ref={ref}
          type={type}
          // 40px where the caller asks for a low field (a toolbar), 48px in forms
          size={/(^|\s)h-(8|9|10)(\s|$)/.test(className ?? "") ? "md" : "lg"}
          tint={1}
          clearable={false}
          className={cn("w-full min-w-0 !shrink", outer)}
          inputClassName={cn(inner)}
        />
      )
    }
    return (
      <input
        type={type}
        className={cn(
          "flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background file:border-0 file:bg-transparent file:text-sm file:font-medium file:text-foreground placeholder:text-muted-foreground focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = "Input"

export { Input }

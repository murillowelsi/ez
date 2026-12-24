import * as React from "react";

import { GlassCard } from "@/components/liquid-glass/glass-card";
import { cn } from "@/lib/utils";

// A field lies flat: a thin line, and none of the shadow a card casts
const RIM = { borderAlpha: 0.12, dark: { borderAlpha: 0.3 } };

/** Many lines of text. The library has no such field, so this is its card in the grey of its one-line field */
const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(({ className, ...props }, ref) => (
  <GlassCard tint={1} optics={RIM} className="glass-grey [&>span[aria-hidden]]:!shadow-none relative flex w-full rounded-[24px] has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-ring">
    <textarea
      ref={ref}
      className={cn(
        "min-h-[88px] w-full rounded-[inherit] border-0 bg-transparent px-[18px] py-3 text-base font-medium outline-hidden placeholder:font-normal placeholder:text-current/50 disabled:cursor-not-allowed disabled:opacity-50",
        className
      )}
      {...props}
    />
  </GlassCard>
));
Textarea.displayName = "Textarea";

export { Textarea };

import * as React from "react";
import { useLocation } from "react-router-dom";

import { GlassCard } from "@/components/liquid-glass";
import { useGlassUI } from "@/hooks/use-glass-ui";
import { cn } from "@/lib/utils";

/**
 * A card surface. In the athlete app on a phone it is the Liquid Glass card;
 * elsewhere a plain div with the same classes.
 */
export const GlassSurface = React.forwardRef<HTMLDivElement, React.HTMLAttributes<HTMLDivElement>>(
  ({ className, children, style, ...props }, ref) => {
    const glass = useGlassUI();
    const { pathname } = useLocation();

    if (!glass || !pathname.startsWith("/athlete")) {
      return (
        <div ref={ref} className={className} style={style} {...props}>
          {children}
        </div>
      );
    }
    const { backgroundImage, ...boxStyle } = style ?? {};
    return (
      // The glass paints its own fill, so the card's flat one is left out. Full tint: the page behind
      // a card is plain, and a see-through one keeps traces of a sheet that opened over it.
      <GlassCard tint={1} {...props} style={boxStyle} {...({ ref } as object)} className={cn("relative", className?.replace(/(^|\s)(bg-card|bg-workout-card)(?=\s|$)/g, "$1"))}>
        {/* A card's glow lies on the glass, under what is written on it */}
        {backgroundImage && <span aria-hidden className="pointer-events-none absolute inset-0 -z-[1] rounded-[inherit]" style={{ backgroundImage }} />}
        {children}
      </GlassCard>
    );
  }
);
GlassSurface.displayName = "GlassSurface";

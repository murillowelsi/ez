import * as React from "react";
import { useLocation } from "react-router-dom";

import { GlassCard } from "@/components/liquid-glass";
import { isAppPath } from "@/hooks/use-glass-ui";
import { cn } from "@/lib/utils";

/** How the card looks on the public site, which is not glass */
const PANEL = "ui-glass rounded-[28px] border bg-card text-card-foreground";

interface Props extends React.HTMLAttributes<HTMLDivElement> {
  /** Changes to the plain look only; the glass draws its own corners, rim and shadow */
  panelClassName?: string;
}

/**
 * A card surface. In the app (coach and athlete) it is the Liquid Glass card,
 * on every screen size; on the public site a plain panel. `className` holds layout
 * and padding only: corners, border, fill and shadow belong to the card, and a
 * card never sits inside another card.
 */
export const GlassSurface = React.forwardRef<HTMLDivElement, Props>(({ className, panelClassName, children, style, ...props }, ref) => {
  const { pathname } = useLocation();

  if (!isAppPath(pathname)) {
    return (
      <div ref={ref} className={cn(PANEL, panelClassName, className)} style={style} {...props}>
        {children}
      </div>
    );
  }
  const { backgroundImage, ...boxStyle } = style ?? {};
  return (
    // Full tint: the page behind is one flat colour, with nothing to bend, and a see-through card
    // keeps traces of a sheet that opened over it. Never `overflow-hidden` on it: that cuts off the
    // rim and the shadow. What has to follow the corners goes in a `rounded-[inherit]` box inside.
    <GlassCard tint={1} {...props} style={boxStyle} {...({ ref } as object)} className={cn("glass-tone relative", className)}>
      {/* A card's glow lies on the glass, under what is written on it */}
      {backgroundImage && <span aria-hidden className="pointer-events-none absolute inset-0 -z-[1] rounded-[inherit]" style={{ backgroundImage }} />}
      {children}
    </GlassCard>
  );
});
GlassSurface.displayName = "GlassSurface";

import { GlassLayer, type GlassOptics } from "@/components/liquid-glass/glass-layer";
import { cn } from "@/lib/utils";

// The bars' glass (GlassTabBar), which is GlassCard's own look, with a fine edge on the light page too
const OPTICS: GlassOptics = {
  bendMode: "radial",
  borderColor: "#000000",
  borderAlpha: 0.12,
  frostMix: 1,
  frostEdge: 1,
  saturation: 1.5,
  refraction: 1,
  bendDepth: 0.7,
  bendCurve: 12,
  dispersion: 0,
  magnify: 0,
  light: 0,
  cursorLight: false,
  shadow: 0,
  dark: { borderColor: "#ffffff", borderAlpha: 0.45, outlineColor: "#000000", outlineAlpha: 0.17 },
};

/**
 * The glass a whole page lies on. It is an element of its own behind the page, so the page scrolls
 * and the glass does not. `except`: what lies in front of it; the glass would show it as a reflection.
 */
export function GlassPanel({ except, className }: { except: string; className?: string }) {
  return (
    <div
      aria-hidden
      data-glass-host=""
      className={cn("glass-tone pointer-events-none border border-black/10 bg-white/80 dark:border-white/45 dark:bg-[#2a2a2d]/80", className)}
    >
      <GlassLayer material="clear" tint={0.82} blur={14} swell={false} except={except} optics={OPTICS} />
    </div>
  );
}

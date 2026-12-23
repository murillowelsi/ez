import { BAR_GLASS } from "@/components/glass/barGlass";
import { GlassButtonGroup, GlassButtonGroupItem } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

/** The "EZ" mark: a Liquid Glass button group of one, at the start of the phone's top bar */
export function GlassLogo({ to, label, className }: { to: string; label: string; className?: string }) {
  return (
    <GlassButtonGroup {...BAR_GLASS} className={cn("shrink-0", className)}>
      <GlassButtonGroupItem asChild className="!h-10 w-10 !px-0">
        <Link to={to} aria-label={label}>
          <span className="font-display text-[22px] font-extrabold leading-none tracking-tighter text-primary">EZ</span>
        </Link>
      </GlassButtonGroupItem>
    </GlassButtonGroup>
  );
}

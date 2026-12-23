import { BAR_GLASS } from "@/components/glass/barGlass";
import { GlassButtonGroup, GlassButtonGroupItem } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

export interface GlassActionItem {
  id: string;
  label: string;
  icon: React.ElementType;
  onSelect: () => void;
  /** A count, or `true` for a plain dot */
  badge?: number | boolean;
}

/** The top bar's actions: a Liquid Glass button group. The classes size the items and mark the open one. */
export function GlassActionBar({
  label,
  items,
  value,
  large,
}: {
  label: string;
  items: GlassActionItem[];
  value: string | null;
  /** Bigger buttons with the name under the icon, for the bottom bar */
  large?: boolean;
}) {
  return (
    <GlassButtonGroup {...BAR_GLASS} aria-label={label}>
      {items.map((item) => (
        <GlassButtonGroupItem
          key={item.id}
          aria-label={item.label}
          title={item.label}
          aria-pressed={item.id === value}
          onClick={item.onSelect}
          className={cn("relative !px-0 hover:bg-foreground/10", large ? "!h-[52px] w-[min(66px,18vw)]" : "w-10", item.id === value && "bg-foreground/15 text-primary")}
        >
          {/* One box of our own: the item wraps what it is given, so the column is made here */}
          <span className="flex flex-col items-center gap-1">
            <span className="relative">
              <item.icon className={large ? "!size-[22px]" : "!size-[18px]"} />
              {typeof item.badge === "number" && item.badge > 0 && (
                <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[9px] font-bold text-white">
                  {item.badge > 9 ? "9+" : item.badge}
                </span>
              )}
              {item.badge === true && <span className="absolute -right-1 -top-1 h-2 w-2 rounded-full bg-red-500 ring-2 ring-background" />}
            </span>
            {large && <span className="text-[11px] leading-none">{item.label}</span>}
          </span>
        </GlassButtonGroupItem>
      ))}
    </GlassButtonGroup>
  );
}

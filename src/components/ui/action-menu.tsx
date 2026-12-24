import { useLanguage } from "@/contexts/LanguageContext";
import { ResponsiveModal, useInWindow } from "@/components/ui/responsive-modal";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { GlassRow } from "@/components/glass/GlassRow";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";
import { cloneElement, isValidElement, useState } from "react";

export interface ActionMenuItem {
  icon: React.ElementType;
  label: string;
  /** Second line, shown in the mobile sheet only */
  hint?: string;
  onClick: () => void;
  destructive?: boolean;
  loading?: boolean;
  hidden?: boolean;
}

interface ActionMenuProps {
  /** Heading of the mobile sheet (and a small label atop the desktop menu) */
  title?: string;
  items: ActionMenuItem[];
  /** The "⋮" button; receives the click handler */
  children: React.ReactElement;
  align?: "start" | "end";
}

/**
 * Row actions behind a "⋮" button: an anchored dropdown on desktop, a bottom
 * sheet on mobile — so desktop never gets a sheet rising from the bottom.
 */
export function ActionMenu({ title, items, children, align = "end" }: ActionMenuProps) {
  // Inside a window even a phone gets the menu by the button: never a sheet on a sheet
  const inWindow = useInWindow();
  const isMobile = useIsMobile() && !inWindow;
  const { t } = useLanguage();
  const [open, setOpen] = useState(false);
  const visible = items.filter((i) => !i.hidden);
  // Destructive actions go last, behind a separator
  const regular = visible.filter((i) => !i.destructive);
  const destructive = visible.filter((i) => i.destructive);

  if (!isMobile) {
    // The kit's trigger is its own glass button: it takes the icon and name of the one passed in
    const own = children.props as { children?: React.ReactNode; "aria-label"?: string };
    return (
      <GlassDropdownMenu>
        <GlassDropdownMenuTrigger
          data-glass-fill=""
          className="!h-9 w-9 !px-0 dark:!bg-[#343436]"
          aria-label={own["aria-label"]}
          onClick={(e: React.MouseEvent) => e.stopPropagation()}
        >
          {own.children}
        </GlassDropdownMenuTrigger>
        <GlassDropdownMenuContent align={align} className="min-w-56" onClick={(e: React.MouseEvent) => e.stopPropagation()}>
          {regular.map((item) => (
            <GlassDropdownMenuItem key={item.label} onSelect={item.onClick} disabled={item.loading}>
              {item.loading ? <Loader2 className="animate-spin" /> : <item.icon />}
              {item.label}
            </GlassDropdownMenuItem>
          ))}
          {regular.length > 0 && destructive.length > 0 && <GlassDropdownMenuSeparator />}
          {destructive.map((item) => (
            <GlassDropdownMenuItem key={item.label} onSelect={item.onClick} data-destructive="">
              <item.icon />
              {item.label}
            </GlassDropdownMenuItem>
          ))}
        </GlassDropdownMenuContent>
      </GlassDropdownMenu>
    );
  }

  const trigger = isValidElement(children)
    ? cloneElement(children as React.ReactElement<{ onClick?: (e: React.MouseEvent) => void }>, {
        onClick: (e: React.MouseEvent) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen(true);
        },
      })
    : children;

  return (
    <>
      {trigger}
      <ResponsiveModal open={open} onOpenChange={setOpen} title={title ?? t.common.actions} size="sm">
          <div className="space-y-2">
            {[...regular, ...destructive].map((item) => (
              <GlassRow
                key={item.label}
                disabled={item.loading}
                className={cn(item.destructive && "!text-destructive-ink")}
                onClick={() => {
                  setOpen(false);
                  item.onClick();
                }}
              >
                {item.loading ? <Loader2 className="h-5 w-5 animate-spin shrink-0" /> : <item.icon className="h-5 w-5 shrink-0" />}
                <span className="min-w-0">
                  <span className="block">{item.label}</span>
                  {item.hint && <span className="block text-xs font-normal text-muted-foreground">{item.hint}</span>}
                </span>
              </GlassRow>
            ))}
          </div>
      </ResponsiveModal>
    </>
  );
}

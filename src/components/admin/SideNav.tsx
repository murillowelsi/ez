import { GlassTabs } from "@/components/liquid-glass";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Portal as TooltipPortal } from "@radix-ui/react-tooltip";
import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export interface SideNavItem {
  href: string;
  label: string;
  icon: React.ElementType;
  badge?: number;
}

// Each page mounts its own AdminLayout: remembering the last item lets the lens slide from it
let lastValue: string | null = null;
// Same reason: a keyboard user gets focus back on the menu after the page changes
let restoreFocus = false;

/** The coach's side menu: the library's vertical tabs, so the glass lens marks the page */
export function SideNav({ items, label }: { items: SideNavItem[]; label: string }) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const active = items.find((i) => (i.href === "/admin" ? pathname === "/admin" : pathname.startsWith(i.href)))?.href ?? null;
  const [value, setValue] = useState(lastValue ?? active);
  // Controlled: hover reaches the icon, but keyboard focus lands on the tab around it
  const [tip, setTip] = useState<string | null>(null);
  const hrefOf = (target: EventTarget) =>
    (target as HTMLElement).closest('[role="radio"]')?.querySelector<HTMLElement>("[data-href]")?.dataset.href;

  const navRef = useRef<HTMLElement>(null);
  useEffect(() => {
    // Only once the lens is on the new page: focusing the previous item would select it again
    if (!restoreFocus || value !== active) return;
    restoreFocus = false;
    navRef.current?.querySelector<HTMLElement>('[role="radio"][tabindex="0"]')?.focus();
  }, [value, active]);

  useEffect(() => {
    lastValue = active;
    setValue(active);
  }, [active]);

  return (
    <nav
      ref={navRef}
      className="min-h-0 flex-1 overflow-y-auto px-1.5 py-2 [scrollbar-width:none]"
      // Picking the item already selected changes nothing in a tab list: go back to its page from a subpage
      onClick={(e) => {
        const href = hrefOf(e.target);
        if (href && href === active && href !== pathname) navigate(href);
      }}
      onFocus={(e) => e.target.matches(":focus-visible") && setTip(hrefOf(e.target) ?? null)}
      onBlur={() => setTip(null)}
    >
      <TooltipProvider delayDuration={100}>
      <GlassTabs
        aria-label={label}
        orientation="vertical"
        value={value}
        onValueChange={(href) => {
          restoreFocus = !!navRef.current?.querySelector(":focus-visible");
          navigate(href);
        }}
        // The sidebar is the bar: the tabs' own track would draw a second one inside it
        className='w-full !rounded-[28px] !bg-transparent [&>[role=radio]]:!h-12 [&>[role=radio]]:!px-0'
        options={items.map((item) => ({
          value: item.href,
          "aria-label": item.label,
          label: (
            <Tooltip open={tip === item.href} onOpenChange={(open) => setTip(open ? item.href : null)}>
              <TooltipTrigger asChild>
                <span data-href={item.href} className="relative flex h-12 w-14 items-center justify-center">
                  <item.icon className="!size-5" />
                  {!!item.badge && (
                    <span className="absolute top-1 right-2 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[9px] font-bold text-white">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  )}
                </span>
              </TooltipTrigger>
              {/* Portal: the sidebar scrolls and blurs, which would clip the tooltip */}
              <TooltipPortal>
                <TooltipContent side="right" sideOffset={14} className="z-[100]">{item.label}</TooltipContent>
              </TooltipPortal>
            </Tooltip>
          ),
        }))}
      />
      </TooltipProvider>
    </nav>
  );
}

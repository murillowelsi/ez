import { GlassCard, GlassTabs } from "@/components/liquid-glass";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Portal as TooltipPortal } from "@radix-ui/react-tooltip";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { startTransition, useEffect, useLayoutEffect, useState, useSyncExternalStore } from "react";
import { useLocation, useNavigate } from "react-router-dom";

export interface GlassTabItem {
  href: string;
  label: string;
  icon: React.ElementType;
  exact?: boolean;
  badge?: number;
  /** Shown in place of the icon: the person's own photo on "You" */
  photo?: string | null;
}

interface GlassTabBarProps {
  items: GlassTabItem[];
  /** Accessible name of the <nav>; defaults to "Main" */
  label?: string;
  className?: string;
  /** Stands on the left, as on the coach's desktop, instead of lying at the bottom */
  side?: boolean;
  /** Side bar only: what sits at its foot */
  footer?: React.ReactNode;
}

type Place = "bottom" | "side";

/*
 * Every page mounts its own layout, which would cut the lens off halfway through its slide.
 * So the page only says which bars it wants, and those (GlassTabBarHost, in App) stay put.
 */
let shown: Partial<Record<Place, GlassTabBarProps>> = {};
const hideTimers: Partial<Record<Place, number>> = {};
const listeners = new Set<() => void>();
const show = (place: Place, next?: GlassTabBarProps) => {
  shown = { ...shown, [place]: next };
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The phone's bottom bar, or the desktop's side bar, asked for by a page's layout */
export function GlassTabBar({ items, label, className, side, footer }: GlassTabBarProps) {
  const place: Place = side ? "side" : "bottom";
  // Icons are components, so they are left out of the comparison
  const key = JSON.stringify([items.map((i) => [i.href, i.label, i.exact, i.badge, i.photo]), label, className, place]);
  useLayoutEffect(() => {
    clearTimeout(hideTimers[place]);
    show(place, { items, label, className, side, footer });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the props
  }, [key]);
  // A layout effect too: its cleanup runs before the next page's bar asks to stay
  useLayoutEffect(
    () => () => {
      hideTimers[place] = window.setTimeout(() => show(place), 60);
    },
    [place]
  );
  return null;
}

export function GlassTabBarHost() {
  const bars = useSyncExternalStore(subscribe, () => shown);
  return (
    <>
      {bars.side && <Bar {...bars.side} />}
      {bars.bottom && <Bar {...bars.bottom} />}
    </>
  );
}

/** The bar itself: icons only (the names are read out), and the kit's glass lens sliding to the open page */
function Bar({ items, className, label: name, side, footer }: GlassTabBarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  // The tab just tapped, until its page is up: the lens leaves at once instead of waiting for the page
  const [tapped, setTapped] = useState<string | null>(null);
  useEffect(() => setTapped(null), [pathname]);
  // A photo that fails to load gives its place back to the icon
  const [brokenPhoto, setBrokenPhoto] = useState<string | null>(null);
  // Side bar: the name beside an icon. Controlled, because keyboard focus lands on the tab around it
  const [tip, setTip] = useState<string | null>(null);

  const hrefOf = (target: EventTarget) =>
    (target as Element).closest('[role="radio"]')?.querySelector<HTMLElement>("[data-href]")?.dataset.href;
  const label = name ?? t.common.mainNavigation;
  const current = items.find((item) => (item.exact ? pathname === item.href : pathname.startsWith(item.href)))?.href ?? null;
  const value = tapped ?? current;

  return (
    <nav
      aria-label={label}
      // No light as the lens lands: on icons this small it read as a flicker
      data-glass-calm=""
      className={cn("pointer-events-none fixed z-40", side ? "bottom-3 left-3 top-[81px] w-20" : "inset-x-0 bottom-0 px-4", className)}
      // Tapping the open tab from one of its subpages goes back to it
      onClick={(e) => {
        const href = hrefOf(e.target);
        if (href && href === current && href !== pathname) navigate(href);
      }}
      onFocus={side ? (e) => e.target.matches(":focus-visible") && setTip(hrefOf(e.target) ?? null) : undefined}
      onBlur={side ? () => setTip(null) : undefined}
    >
      {/* The page fades out behind the bar instead of showing through around it */}
      {!side && <div aria-hidden className="absolute inset-x-0 -top-6 bottom-0 bg-linear-to-t from-background from-25% to-transparent" />}
      <GlassCard
        material="clear"
        tint={0.82}
        blur={14}
        className={cn("glass-tone pointer-events-auto relative rounded-full", side ? "flex h-full flex-col items-center justify-between px-2.5 py-3" : "mx-auto w-fit p-1")}
        style={side ? undefined : { marginBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <GlassTabs
          aria-label={label}
          orientation={side ? "vertical" : "horizontal"}
          value={value}
          onValueChange={(href) => {
            setTapped(href === current ? null : href);
            startTransition(() => navigate(href));
          }}
          // Opaque: the lens takes this colour as it lands and ignores its alpha, so a see-through white landed as solid white
          highlightClassName="bg-[#ececee] dark:bg-[#454548]"
          // The photo stays above the lens: redrawn inside the glass it blurred and lost its ring, so it flickered
          className={cn(
            side ? "w-full !gap-1 [&>[role=radio]]:w-full" : "!gap-0 [&>[role=radio]]:w-16",
            "[&>[role=radio]>span:has(img)]:!z-40 !flex !bg-transparent !p-0 [&>[role=radio]]:!h-12 [&>[role=radio]]:!px-0 [&>[role=radio]]:text-foreground/85 [&>[role=radio][aria-checked=true]]:!text-primary-ink"
          )}
          options={items.map((item) => {
            const open = item.href === value;
            const icon = (
              <span data-href={item.href} className={cn("grid place-items-center", side && "h-12 w-14")}>
                <span className="relative">
                  {/* Filled when open; as attributes, because the lens redraws the icon without its classes */}
                  {item.photo && item.photo !== brokenPhoto ? (
                    <img
                      src={item.photo}
                      alt=""
                      draggable={false}
                      onError={() => setBrokenPhoto(item.photo!)}
                      className={cn("size-8 rounded-full object-cover outline-[2.5px] outline-offset-2 transition-[outline-color] duration-200", open ? "outline-primary" : "outline-transparent")}
                    />
                  ) : (
                    <item.icon className="!size-[26px]" strokeWidth={open ? 2.2 : 1.9} fill={open ? "currentColor" : "none"} fillOpacity={0.28} aria-hidden />
                  )}
                  {!!item.badge && (
                    <span className="absolute -right-2.5 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white">
                      {item.badge > 9 ? "9+" : item.badge}
                    </span>
                  )}
                </span>
              </span>
            );
            return {
              value: item.href,
              "aria-label": item.badge ? `${item.label}, ${item.badge}` : item.label,
              label: side ? (
                <Tooltip open={tip === item.href} onOpenChange={(on) => setTip(on ? item.href : null)}>
                  <TooltipTrigger asChild>{icon}</TooltipTrigger>
                  {/* Portal: the bar's glass would clip it */}
                  <TooltipPortal>
                    <TooltipContent side="right" sideOffset={14} className="z-[100]">{item.label}</TooltipContent>
                  </TooltipPortal>
                </Tooltip>
              ) : (
                icon
              ),
            };
          })}
        />
        {footer}
      </GlassCard>
    </nav>
  );
}

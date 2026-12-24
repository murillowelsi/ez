import { GlassCard, GlassTabs } from "@/components/liquid-glass";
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
}

/*
 * Every page mounts its own layout, which would cut the lens off halfway through its slide.
 * So the page only says which bar it wants, and one bar (GlassTabBarHost, in App) stays put.
 */
let shown: GlassTabBarProps | null = null;
let hideTimer = 0;
const listeners = new Set<() => void>();
const show = (next: GlassTabBarProps | null) => {
  shown = next;
  listeners.forEach((listener) => listener());
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

/** The phone's bottom bar, asked for by a page's layout */
export function GlassTabBar({ items, label, className }: GlassTabBarProps) {
  // Icons are components, so they are left out of the comparison
  const key = JSON.stringify([items.map((i) => [i.href, i.label, i.exact, i.badge, i.photo]), label, className]);
  useLayoutEffect(() => {
    clearTimeout(hideTimer);
    show({ items, label, className });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` stands for the props
  }, [key]);
  // A layout effect too: its cleanup runs before the next page's bar asks to stay
  useLayoutEffect(
    () => () => {
      hideTimer = window.setTimeout(() => show(null), 60);
    },
    []
  );
  return null;
}

/** The bar itself: icons only (the names are read out), and the kit's glass lens sliding to the open page */
export function GlassTabBarHost() {
  const bar = useSyncExternalStore(subscribe, () => shown);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  // The tab just tapped, until its page is up: the lens leaves at once instead of waiting for the page
  const [tapped, setTapped] = useState<string | null>(null);
  useEffect(() => setTapped(null), [pathname]);
  // A photo that fails to load gives its place back to the icon
  const [brokenPhoto, setBrokenPhoto] = useState<string | null>(null);
  if (!bar) return null;

  const { items, className } = bar;
  const label = bar.label ?? t.common.mainNavigation;
  const current = items.find((item) => (item.exact ? pathname === item.href : pathname.startsWith(item.href)))?.href ?? null;
  const value = tapped ?? current;

  return (
    <nav
      aria-label={label}
      // No light as the lens lands: on icons this small it read as a flicker
      data-glass-calm=""
      className={cn("pointer-events-none fixed inset-x-0 bottom-0 z-40 px-4", className)}
      // Tapping the open tab from one of its subpages goes back to it
      onClick={(e) => {
        const href = (e.target as Element).closest('[role="radio"]')?.querySelector<HTMLElement>("[data-href]")?.dataset.href;
        if (href && href === current && href !== pathname) navigate(href);
      }}
    >
      {/* The page fades out behind the bar instead of showing through around it */}
      <div aria-hidden className="absolute inset-x-0 -top-6 bottom-0 bg-linear-to-t from-background from-25% to-transparent" />
      <GlassCard
        material="clear"
        tint={0.82}
        blur={14}
        className="tab-bar-glass pointer-events-auto relative mx-auto w-fit rounded-full p-1"
        style={{ marginBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        <GlassTabs
          aria-label={label}
          value={value}
          onValueChange={(href) => {
            setTapped(href === current ? null : href);
            startTransition(() => navigate(href));
          }}
          // Opaque: the lens takes this colour as it lands and ignores its alpha, so a see-through white landed as solid white
          highlightClassName="bg-[#ececee] dark:bg-[#454548]"
          // The photo stays above the lens: redrawn inside the glass it blurred and lost its ring, so it flickered
          className="[&>[role=radio]>span:has(img)]:!z-40 !flex !gap-0 !bg-transparent !p-0 [&>[role=radio]]:!h-12 [&>[role=radio]]:w-16 [&>[role=radio]]:!px-0 [&>[role=radio]]:text-foreground/85 [&>[role=radio][aria-checked=true]]:!text-primary-ink"
          options={items.map((item) => {
            const open = item.href === value;
            return {
              value: item.href,
              "aria-label": item.badge ? `${item.label}, ${item.badge}` : item.label,
              label: (
                <span data-href={item.href} className="grid place-items-center">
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
              ),
            };
          })}
        />
      </GlassCard>
    </nav>
  );
}

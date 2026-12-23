import { GlassActionBar } from "@/components/glass/GlassActionBar";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { useLocation, useNavigate } from "react-router-dom";

export interface GlassTabItem {
  href: string;
  label: string;
  icon: React.ElementType;
  exact?: boolean;
  badge?: number;
}

interface GlassTabBarProps {
  items: GlassTabItem[];
  /** Accessible name of the <nav>; defaults to "Main" */
  label?: string;
  className?: string;
}

/** The phone's bottom bar: the same component as the top bar's actions, one item per page */
export function GlassTabBar({ items, label, className }: GlassTabBarProps) {
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const current = items.find((item) => (item.exact ? pathname === item.href : pathname.startsWith(item.href)));

  return (
    <nav
      aria-label={label ?? t.common.mainNavigation}
      className={cn("fixed inset-x-0 z-50 flex justify-center", className)}
      style={{ bottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
    >
      <GlassActionBar
        large
        label={label ?? t.common.mainNavigation}
        value={current?.href ?? null}
        items={items.map((item) => ({
          id: item.href,
          label: item.label,
          icon: item.icon,
          badge: item.badge || undefined,
          onSelect: () => navigate(item.href),
        }))}
      />
    </nav>
  );
}

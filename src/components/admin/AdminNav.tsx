import { CalendarDays, Dumbbell, ExternalLink, Home, LayoutGrid, LogOut, MessageSquareQuote, Settings, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { GlassTabBar } from "@/components/glass/GlassTabBar";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTopBarMenu } from "@/contexts/TopBarMenuContext";
import { auth } from "@/lib/firebase";
import { subscribeToMentionCount } from "@/services/timelineService";

/** The coach's photo at the foot of the side bar: settings, the site and signing out */
function AccountMenu() {
  const { user, displayName, photoURL } = useAuth();
  const { t } = useLanguage();
  const { setIsMenuOpen } = useTopBarMenu();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await auth.signOut();
    navigate("/admin/login");
  };

  return (
    <GlassDropdownMenu>
      <GlassDropdownMenuTrigger
        className="!h-11 !w-11 !px-0"
        title={displayName || user?.email || undefined}
        aria-label={displayName || user?.email || t.admin.panel}
      >
        <CachedAvatar
          src={photoURL}
          alt={displayName || ""}
          fallback={(displayName || user?.email || "?").charAt(0).toUpperCase()}
          className="h-8 w-8 shrink-0"
          fallbackClassName="bg-primary text-primary-foreground text-sm font-semibold"
        />
      </GlassDropdownMenuTrigger>
      <GlassDropdownMenuContent
        side="top"
        align="start"
        // Near-solid behind the items: on plain glass the names on the page showed through
        className="w-56 [&_[data-glass-list]]:rounded-[18px] [&_[data-glass-list]]:bg-popover/95"
      >
        <GlassDropdownMenuItem onSelect={() => setIsMenuOpen(true)}>
          <Settings />
          {t.settings.title}
        </GlassDropdownMenuItem>
        <GlassDropdownMenuItem onSelect={() => navigate("/")}>
          <ExternalLink />
          {t.admin.viewSite}
        </GlassDropdownMenuItem>
        <GlassDropdownMenuSeparator />
        <GlassDropdownMenuItem destructive onSelect={handleLogout}>
          <LogOut />
          {t.auth.logout}
        </GlassDropdownMenuItem>
      </GlassDropdownMenuContent>
    </GlassDropdownMenu>
  );
}

/** The coach's navigation: one glass bar, at the bottom on a phone and on the left on a desktop */
export function AdminNav({ hideBottom }: { hideBottom?: boolean }) {
  const { t } = useLanguage();
  const { user } = useAuth();
  const [feedUnreadCount, setFeedUnreadCount] = useState(0);

  useEffect(() => {
    if (!user) return;
    return subscribeToMentionCount(user.uid, setFeedUnreadCount);
  }, [user]);

  const home = { href: "/admin", label: t.admin.nav.home, icon: Home, exact: true };
  const users = { href: "/admin/users", label: t.admin.nav.users, icon: Users };
  const workouts = { href: "/admin/workouts", label: t.admin.nav.workouts, icon: Dumbbell };
  const calendar = { href: "/admin/calendar", label: t.admin.nav.calendar, icon: CalendarDays };
  const feed = { href: "/admin/timeline", label: t.admin.nav.timeline, icon: LayoutGrid, badge: feedUnreadCount };
  const testimonials = { href: "/admin/testimonials", label: t.admin.nav.testimonials, icon: MessageSquareQuote };

  return (
    <>
      <GlassTabBar
        side
        label={t.admin.panel}
        items={[home, users, workouts, calendar, feed, testimonials]}
        footer={<AccountMenu />}
        className="hidden md:block"
      />
      {!hideBottom && <GlassTabBar items={[home, users, feed, calendar, workouts]} className="md:hidden" />}
    </>
  );
}

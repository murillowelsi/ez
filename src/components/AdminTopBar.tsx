import { EzMark } from "@/components/EzMark";
import { GlassLogo } from "@/components/glass/GlassLogo";
import { MessageSquare, Flame, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useLanguage } from "../contexts/LanguageContext";
import { useTimelineActions } from "../contexts/TimelineActionsContext";
import { GlassActionBar } from "@/components/glass/GlassActionBar";
import { SettingsModal } from "@/components/settings/SettingsModal";

interface AdminTopBarProps {
  chatUnreadCount?: number;
  pageTitle?: string;
}

const AdminTopBar = ({ chatUnreadCount = 0, pageTitle }: AdminTopBarProps) => {
  const { t } = useLanguage();
  const location = useLocation();
  const navigate = useNavigate();
  const { createOpen, setCreateOpen, activityOpen, setActivityOpen, activityUnreadCount } = useTimelineActions();

  const navItems = [
    { href: "/admin", label: t.admin.nav.home, exact: true },
    { href: "/admin/users", label: t.admin.nav.users },
    { href: "/admin/workouts", label: t.admin.nav.workouts },
    { href: "/admin/calendar", label: t.admin.nav.calendar },
    { href: "/admin/subscriptions", label: t.admin.nav.subscriptions },
    { href: "/admin/chat", label: t.admin.nav.chat },
    { href: "/admin/timeline", label: t.admin.nav.timeline },
  ];

  const currentTitle = pageTitle ?? navItems.find((item) =>
    item.exact ? location.pathname === item.href : location.pathname.startsWith(item.href)
  )?.label ?? (location.pathname.startsWith("/admin/athletes") ? t.admin.nav.users : "");

  return (
    <>
    <header className="fixed w-full z-50">
      <div aria-hidden className="glass-fade absolute inset-x-0 top-0 -bottom-4 pointer-events-none" />
      <div className="relative px-4 py-4 md:pl-7 md:pr-8 flex items-center justify-between">
        <GlassLogo to="/admin" label={t.admin.nav.home} className="md:hidden" />
        <Link
          to="/admin"
          aria-label={t.admin.nav.home}
          className="hidden items-center gap-2 hover:opacity-80 transition-opacity md:flex"
        >
          <EzMark className="h-9" />
        </Link>

        {currentTitle && (
          <h1 className="min-w-0 flex-1 truncate px-2 text-center text-lg font-semibold md:absolute md:left-1/2 md:-translate-x-1/2">
            {currentTitle}
          </h1>
        )}

        <GlassActionBar
          label={t.common.actions}
          value={createOpen ? "create" : activityOpen ? "activity" : location.pathname.startsWith("/admin/chat") ? "chat" : null}
          items={[
            { id: "create", label: t.timeline.newPost, icon: Plus, onSelect: () => setCreateOpen(true) },
            { id: "activity", label: t.timeline.activity.title, icon: Flame, badge: activityUnreadCount > 0, onSelect: () => setActivityOpen(true) },
            { id: "chat", label: t.admin.nav.chat, icon: MessageSquare, badge: chatUnreadCount, onSelect: () => navigate("/admin/chat") },
          ]}
        />
      </div>
    </header>

      <SettingsModal />
    </>
  );
};

export default AdminTopBar;

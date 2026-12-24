import { useTopBarMenu } from "@/contexts/TopBarMenuContext";
import { cn } from "@/lib/utils";
import { CalendarDays, Dumbbell, ExternalLink, Home, LayoutGrid, LogOut, Settings, MessageSquareQuote, Shield, UserRound, Users } from "lucide-react";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import {
  GlassDropdownMenu,
  GlassDropdownMenuContent,
  GlassDropdownMenuItem,
  GlassDropdownMenuSeparator,
  GlassDropdownMenuTrigger,
} from "@/components/liquid-glass/glass-dropdown-menu";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import { auth } from "../lib/firebase";
import AdminTopBar from "./AdminTopBar";
import { SideNav } from "@/components/admin/SideNav";
import "@/styles/glass-admin.css";
import { useGlassRefresh } from "@/hooks/use-glass-refresh";
import { ChatService } from "../services/chat";
import { NotificationService } from "../services/notifications";
import { BottomNav } from "./admin/BottomNav";
import { CreatePostModal } from "./timeline/CreatePostModal";
import type { ComposerResult } from "@/types/timeline";
import { ActivityDrawer } from "./timeline/ActivityDrawer";
import { useTimelineActions } from "../contexts/TimelineActionsContext";
import { createMentionNotifications, createTimelinePost } from "../services/timelineService";
import { useToast } from "../hooks/use-toast";
import { usePushBootstrap } from "@/hooks/usePush";
import { FCMService } from "@/services/fcm";

interface AdminLayoutProps {
  children: React.ReactNode;
  fullHeight?: boolean;
  /** With fullHeight: the page scrolls on under the floating bottom bar */
  underNav?: boolean;
  hideBottomNav?: boolean;
  pageTitle?: string;
  /** Phones: a full-screen view (an open chat) covers the page, so drop the top bar */
  immersive?: boolean;
}

const AdminLayout = ({ children, fullHeight = false, underNav = false, hideBottomNav = false, pageTitle, immersive = false }: AdminLayoutProps) => {
  const { user, userRole, displayName, photoURL } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const { createOpen, setCreateOpen, activityOpen, setActivityOpen } = useTimelineActions();

  // Coach devices get push too: refresh the token if already allowed (never
  // asks), and show FCM messages that arrive while the app is open
  usePushBootstrap();
  useEffect(() => {
    if (!user) return;
    return FCMService.listenForeground("/admin/chat");
  }, [user]);

  const handleCreate = async ({ caption, imageUrls, mentions }: ComposerResult) => {
    if (!user || !userRole) return;
    const authorName = displayName || user.email || "User";
    const postId = await createTimelinePost({ caption, imageUrls, mentions }, user.uid, authorName, userRole, photoURL);
    if (mentions.length) {
      await createMentionNotifications(postId, mentions.map((m) => m.id), authorName, caption);
    }
    toast({ title: t.timeline.postShared });
  };

  const navItems = [
    { href: "/admin", label: t.admin.nav.home, icon: Home },
    { href: "/admin/users", label: t.admin.nav.users, icon: Users },
    { href: "/admin/workouts", label: t.admin.nav.workouts, icon: Dumbbell },
    { href: "/admin/calendar", label: t.admin.nav.calendar, icon: CalendarDays },
    { href: "/admin/timeline", label: t.admin.nav.timeline, icon: LayoutGrid },
    { href: "/admin/testimonials", label: t.admin.nav.testimonials, icon: MessageSquareQuote },
  ];
  const navigate = useNavigate();
  const [chatUnreadCount, setChatUnreadCount] = useState(0);

  // Track previous lastMessageTime per chat to detect genuinely new messages

  // Subscribe to all chats — calculate unread count and detect new messages
  useEffect(() => {
    if (!user) return;

    const unsubscribe = ChatService.subscribeToAllChats((chats) => {
      let totalUnread = 0;

      chats.forEach((chat) => {
        if (chat.unreadCount && chat.unreadCount[user.uid]) {
          totalUnread += chat.unreadCount[user.uid];
        }


      });


      setChatUnreadCount(totalUnread);
      NotificationService.setBadge(totalUnread);
    });

    return () => unsubscribe();
  }, [user]);

  useGlassRefresh();

  // The coach portal's glass theme; on <body> so dialogs and menus get it too
  // Before paint, so the sidebar doesn't animate from its unthemed position
  useLayoutEffect(() => {
    document.body.classList.add("ez-glass");
    return () => document.body.classList.remove("ez-glass");
  }, []);

  const { setIsMenuOpen } = useTopBarMenu();

  const handleLogout = async () => {
    await auth.signOut();
    navigate("/admin/login");
  };

  const account = (
    <>
      {/* Account */}
      <div className="p-3 flex shrink-0 flex-col items-center">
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
      </div>
    </>
  );

  return (
    <div className={cn("ez-shell bg-background", fullHeight ? "h-dvh overflow-hidden" : "min-h-dvh")}>
      <div className={cn(immersive && "max-md:hidden")}>
        <AdminTopBar chatUnreadCount={chatUnreadCount} pageTitle={pageTitle} />
      </div>

      <div className={cn("pt-[73px] flex", fullHeight ? "h-dvh" : "min-h-[calc(100dvh-73px)]")}>
        {/* Desktop Sidebar */}
        <aside className={cn(
          "ez-sidebar hidden md:flex border-r bg-card flex-col fixed left-0 top-[73px] h-[calc(100dvh-73px)] overflow-clip transition-[width] duration-300",
          "w-20"
        )}>
          <SideNav
            label={t.admin.panel}
            items={navItems.map((item) => ({ ...item, badge: item.href === "/admin/chat" ? chatUnreadCount : 0 }))}
          />
          {account}
        </aside>

        {/* Main content */}
        <main className={cn(
          "min-w-0 flex-1 transition-all duration-300",
          fullHeight ? (hideBottomNav || underNav ? "overflow-hidden flex flex-col min-h-0" : "overflow-hidden flex flex-col min-h-0 pb-22 md:pb-0") : cn("overflow-x-clip md:overflow-auto md:pb-0 [&>*]:overflow-x-clip", hideBottomNav ? "pb-6" : "pb-28"),
          "md:ml-20"
        )}>
          {children}
        </main>
      </div>
      {!hideBottomNav && <BottomNav />}

      <CreatePostModal
        open={createOpen}
        onOpenChange={setCreateOpen}
        onSubmit={handleCreate}
      />
      <ActivityDrawer
        open={activityOpen}
        onOpenChange={setActivityOpen}
      />
    </div>
  );
};

export default AdminLayout;

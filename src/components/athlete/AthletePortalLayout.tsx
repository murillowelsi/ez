import { GlassActionBar } from "@/components/glass/GlassActionBar";
import { GlassLogo } from "@/components/glass/GlassLogo";
import { cn } from "@/lib/utils";
import { Bell, Calendar, Home, LayoutGrid, MessageSquare, User } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { ChatService } from "@/services/chat";
import { createMentionNotifications, createTimelinePost, subscribeToMentionCount } from "@/services/timelineService";
import { NotificationService } from "@/services/notifications";
import { FCMService } from "@/services/fcm";
import { useEffect, useState } from "react";
import { GlassTabBar } from "@/components/glass/GlassTabBar";
import { useTimelineActions } from "@/contexts/TimelineActionsContext";
import { CreatePostModal } from "@/components/timeline/CreatePostModal";
import type { ComposerResult } from "@/types/timeline";
import { ActivityDrawer } from "@/components/timeline/ActivityDrawer";
import { useToast } from "@/hooks/use-toast";
import { usePageTitle } from "@/hooks/usePageTitle";
import { SettingsModal } from "@/components/settings/SettingsModal";
import { usePushBootstrap } from "@/hooks/usePush";
import { refreshWatchOnOpen, useWatchStatus } from "@/services/watchService";

interface AthletePortalLayoutProps {
  children: React.ReactNode;
  title?: string;
  showHeader?: boolean;
  fullHeight?: boolean;
  /** With fullHeight: the page scrolls on under the floating bottom bar */
  underNav?: boolean;
  hideBottomNav?: boolean;
  /** Phones: a full-screen view (an open chat) covers the page, so drop the top bar */
  immersive?: boolean;
}

const AthletePortalLayout = ({
  children,
  title,
  showHeader = true,
  fullHeight = false,
  underNav = false,
  hideBottomNav = false,
  immersive = false,
}: AthletePortalLayoutProps) => {
  const location = useLocation();
  const navigate = useNavigate();
  const { user, photoURL, userRole, displayName } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  usePushBootstrap();
  usePageTitle(title);

  const navItems = [
    { href: "/athlete", label: t.athlete.nav.home, icon: Home, exact: true, featured: false },
    { href: "/athlete/timeline", label: t.athlete.nav.timeline, icon: LayoutGrid, featured: true },
    { href: "/athlete/calendar", label: t.athlete.nav.calendar, icon: Calendar, featured: false },
    { href: "/athlete/profile", label: t.athlete.nav.profile, icon: User, exact: false, featured: false },
  ];
  const [chatUnreadCount, setChatUnreadCount] = useState(0);
  const [feedUnreadCount, setFeedUnreadCount] = useState(0);
  const { createOpen, setCreateOpen, activityOpen, setActivityOpen, activityUnreadCount } = useTimelineActions();
  const handleCreate = async ({ caption, imageUrls, mentions }: ComposerResult) => {
    if (!user || !userRole) return;
    const authorName = displayName || user.email || "User";
    const postId = await createTimelinePost({ caption, imageUrls, mentions }, user.uid, authorName, userRole, photoURL);
    if (mentions.length) {
      await createMentionNotifications(postId, mentions.map((m) => m.id), authorName, caption);
    }
    toast({ title: t.timeline.postShared });
  };


  useEffect(() => {
    if (!user) return;
    return subscribeToMentionCount(user.uid, setFeedUnreadCount);
  }, [user]);

  const watch = useWatchStatus();
  useEffect(() => {
    if (user) void refreshWatchOnOpen(user.uid);
  }, [user]);

  // Register for push notifications and listen for FCM messages
  useEffect(() => {
    if (!user) return;

    let unsubscribeFCM: (() => void) | null = null;

    // Token refresh happens in usePushBootstrap (only if already allowed and
    // not turned off on this device); here we only listen while the app is open
    const setupFCM = async () => {
      // Listen for foreground messages
      unsubscribeFCM = FCMService.listenForeground('/athlete/chat');
    };

    setupFCM().catch(err => console.error("FCM setup error:", err));

    return () => {
      if (unsubscribeFCM) {
        unsubscribeFCM();
      }
    };
  }, [user]);

  // Subscribe to chats — unread count, badge, and in-app notifications
  useEffect(() => {
    if (!user) return;

    const unsubscribe = ChatService.subscribeToAthleteChats(user.uid, (chats) => {
      const totalUnread = chats.reduce((sum, chat) => {
        return sum + (chat.unreadCount?.[user.uid] || 0);
      }, 0);

      chats.forEach((chat) => {
      });


      setChatUnreadCount(totalUnread);
      NotificationService.setBadge(totalUnread);
    });

    return () => unsubscribe();
  }, [user]);

  return (
    // No minimum height: on iOS 100vh is taller than what shows, so even a short page would scroll
    <div className="ez-portal bg-background flex flex-col">
      {/* Top Header */}
      {showHeader && (
        // Standalone PWA with viewport-fit=cover: keep the bar below the iPhone status bar
        <header className={cn("sticky top-0 z-50 pt-[env(safe-area-inset-top)]", immersive && "max-md:hidden")}>
          <div aria-hidden className="glass-fade absolute inset-x-0 top-0 -bottom-4 pointer-events-none" />
          {/* The mark on the left, the title in the middle of the screen, the actions in one capsule on the right */}
          <div className="relative flex h-16 items-center justify-between px-4">
            <GlassLogo to="/athlete" label={t.athlete.nav.home} />
            <h1 className="pointer-events-none absolute inset-x-28 truncate text-center text-lg font-semibold">
              {location.pathname === "/athlete" || !title ? t.athlete.nav.home : title}
            </h1>

            <GlassActionBar
              label={t.common.actions}
              value={activityOpen ? "activity" : location.pathname.startsWith("/athlete/chat") ? "chat" : null}
              items={[
                { id: "chat", label: t.athlete.chat.title, icon: MessageSquare, badge: chatUnreadCount, onSelect: () => navigate("/athlete/chat") },
                { id: "activity", label: t.timeline.activity.title, icon: Bell, badge: activityUnreadCount > 0, onSelect: () => setActivityOpen(true) },
              ]}
            />
          </div>
        </header>
      )}

      <SettingsModal testimonialHref="/athlete/testimonial" watch={watch} />

      {/* Main content area */}
      <main className={fullHeight ? (hideBottomNav || underNav ? "h-[calc(100dvh-4rem-env(safe-area-inset-top))] overflow-hidden flex flex-col" : "h-[calc(100dvh-9.5rem-env(safe-area-inset-top))] overflow-hidden flex flex-col") : cn("flex-1 overflow-x-hidden", hideBottomNav ? "pb-6" : "pb-28")}>{children}</main>

      {/* Bottom navigation — floating liquid-glass pill */}
      {!hideBottomNav && (
        <GlassTabBar
          items={navItems.map((item) => ({
            ...item,
            badge: item.href === "/athlete/timeline" ? feedUnreadCount : undefined,
            photo: item.href === "/athlete/profile" ? photoURL : undefined,
          }))}
        />
      )}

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

export default AthletePortalLayout;

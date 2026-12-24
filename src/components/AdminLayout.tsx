import { GlassPanel } from "@/components/glass/GlassPanel";
import { cn } from "@/lib/utils";
import { useEffect, useLayoutEffect, useState } from "react";
import { useAuth } from "../contexts/AuthContext";
import { useLanguage } from "../contexts/LanguageContext";
import AdminTopBar from "./AdminTopBar";
import "@/styles/glass-admin.css";
import { useGlassRefresh } from "@/hooks/use-glass-refresh";
import { ChatService } from "../services/chat";
import { NotificationService } from "../services/notifications";
import { AdminNav } from "./admin/AdminNav";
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

  return (
    <div className={cn("ez-shell bg-background", fullHeight ? "h-dvh overflow-hidden" : "min-h-dvh")}>
      <div className={cn(immersive && "max-md:hidden")}>
        <AdminTopBar chatUnreadCount={chatUnreadCount} pageTitle={pageTitle} />
      </div>

      <div className={cn("pt-[73px] flex", fullHeight ? "h-dvh" : "min-h-[calc(100dvh-73px)]")}>
        {/* Desktop: the panel under the page. Its own element, because the page scrolls and the glass must not */}
        <GlassPanel except="main, nav, header" className="fixed bottom-3 left-[6.5rem] right-3 top-[81px] hidden rounded-[28px] md:block" />
        {/* Main content */}
        <main className={cn(
          "min-w-0 flex-1 transition-all duration-300",
          fullHeight ? (hideBottomNav || underNav ? "overflow-hidden flex flex-col min-h-0" : "overflow-hidden flex flex-col min-h-0 pb-22 md:pb-0") : cn("overflow-x-clip md:overflow-auto md:pb-0 [&>*]:overflow-x-clip", hideBottomNav ? "pb-6" : "pb-28"),
          "md:relative md:ml-20"
        )}>
          {children}
        </main>
      </div>
      <AdminNav hideBottom={hideBottomNav} />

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

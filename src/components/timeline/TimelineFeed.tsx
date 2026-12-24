import { GlassButton } from "@/components/liquid-glass";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { AlertTriangle, ArrowUp, Image, Newspaper } from "lucide-react";
import { Button } from "@/components/ui/button";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { TimelinePostCard } from "./TimelinePostCard";
import { getTimelinePosts, subscribeToMentionCount, subscribeToTimelinePosts } from "@/services/timelineService";
import { useAuth } from "@/contexts/AuthContext";
import type { TimelinePost } from "@/types/timeline";
import { Timestamp } from "firebase/firestore";
import { useTimelineActions } from "@/contexts/TimelineActionsContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { useLocation } from "react-router-dom";
import { FeedSkeleton } from "@/components/feedback/skeletons";
import { cn } from "@/lib/utils";
import "@/styles/feed.css";

export type FeedFilter = "all" | "notices" | "workouts";

export function TimelineFeed({ filter = "all", toolbar, className }: {
  filter?: FeedFilter;
  /** Scrolls away with the posts, above the first one (the filter, on phones) */
  toolbar?: ReactNode;
  className?: string;
}) {
  const { user, photoURL, isAdmin } = useAuth();
  const { t } = useLanguage();
  const { toast } = useToast();
  const location = useLocation();
  const scrollToPostId = (location.state as { scrollToPostId?: string })?.scrollToPostId;
  const [realtimePosts, setRealtimePosts] = useState<TimelinePost[]>([]);
  const [extraPosts, setExtraPosts] = useState<TimelinePost[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [retryKey, setRetryKey] = useState(0);
  // Posts that arrived in real time while the person was scrolled down
  const [newPosts, setNewPosts] = useState<TimelinePost[]>([]);
  const seenIds = useRef<Set<string> | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [lastTimestamp, setLastTimestamp] = useState<Timestamp | undefined>();
  const { createOpen, setCreateOpen, activityOpen, setActivityOpen, setActivityUnreadCount } = useTimelineActions();
  const sentinelRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const loadMore = useCallback(async () => {
    if (!hasMore || loadingMore || !lastTimestamp) return;
    setLoadingMore(true);
    try {
      const result = await getTimelinePosts(lastTimestamp);
      setExtraPosts((prev) => [...prev, ...result.posts]);
      setHasMore(result.hasMore);
      setLastTimestamp(result.lastTimestamp);
    } catch {
      toast({ title: t.common.error, description: t.timeline.post.loadMoreError, variant: "destructive" });
    } finally {
      setLoadingMore(false);
    }
  }, [hasMore, loadingMore, lastTimestamp]);

  // Real-time subscription for the first page
  useEffect(() => {
    setLoadError(false);
    const unsubscribe = subscribeToTimelinePosts(
      ({ posts, hasMore: more, lastTimestamp: lastTs }) => {
        // After the first page, anything unseen is new; keep it for the pill
        // when the list is scrolled (the browser keeps the scroll position)
        if (seenIds.current) {
          const fresh = posts.filter((p) => !seenIds.current!.has(p.id));
          if (fresh.length && (scrollRef.current?.scrollTop ?? 0) > 120) {
            setNewPosts((prev) => [...fresh, ...prev]);
          }
        }
        seenIds.current = new Set([...(seenIds.current ?? []), ...posts.map((p) => p.id)]);
        setRealtimePosts(posts);
        setHasMore(more);
        setLastTimestamp(lastTs);
        setLoading(false);
      },
      () => {
        setLoadError(true);
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [retryKey]);

  // Reaching the top clears the "new posts" pill
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => {
      if (el.scrollTop < 40) setNewPosts((prev) => (prev.length ? [] : prev));
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [loading]);

  useEffect(() => {
    if (!user) return;
    return subscribeToMentionCount(user.uid, setActivityUnreadCount);
  }, [user, setActivityUnreadCount]);

  // Infinite scroll via IntersectionObserver
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;
    const observer = new IntersectionObserver(
      (entries) => { if (entries[0].isIntersecting) loadMore(); },
      { rootMargin: "200px" }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  useEffect(() => {
    if (!scrollToPostId || loading) return;
    const el = document.querySelector(`[data-post-id="${scrollToPostId}"]`);
    if (el) {
      setTimeout(() => el.scrollIntoView({ behavior: "smooth", block: "center" }), 100);
      window.history.replaceState({}, "");
    }
  }, [scrollToPostId, loading]);

  const handleDeleted = (postId: string) => {
    setExtraPosts((prev) => prev.filter((p) => p.id !== postId));
  };

  if (loading) {
    return <FeedSkeleton className="ez-feed h-full py-4" />;
  }

  const authorName = user?.email || "User";
  const realtimeIds = new Set(realtimePosts.map((p) => p.id));
  const loaded = [...realtimePosts, ...extraPosts.filter((p) => !realtimeIds.has(p.id))];
  // Notices are what the coach writes; workouts are sessions athletes shared
  const posts = loaded.filter(
    (p) => filter === "all" || (filter === "workouts" ? !!p.workoutSummary : p.authorRole === "admin" && !p.workoutSummary)
  );

  return (
    <div className={cn("ez-feed relative flex flex-col h-full", className)}>
      {/* Create post prompt: stays put, in the posts' column; the list starts behind its middle, so posts slide under it */}
      <div className="pointer-events-none absolute inset-x-0 top-2 z-sticky px-2 md:top-4 md:px-0">
        <div data-glass-layer="" className="feed-bar glass-panel pointer-events-auto mx-auto flex h-[62px] max-w-[600px] items-center gap-3 px-3">
          <CachedAvatar
            src={photoURL}
            alt={t.common.profilePhoto}
            fallback={authorName.charAt(0).toUpperCase()}
            className={cn("h-10 w-10 shrink-0", isAdmin && "ring-2 ring-primary ring-offset-2 ring-offset-card")}
            fallbackClassName={isAdmin ? "bg-primary text-primary-foreground font-bold" : "bg-muted text-foreground font-bold"}
          />
          <button
            onClick={() => setCreateOpen(true)}
            className="flex-1 text-left text-muted-foreground text-base py-1 hover:text-foreground transition-colors"
          >
            {isAdmin ? t.timeline.coach.composerPlaceholder : t.timeline.create.placeholder}
          </button>
          <GlassButton tint={1} backdrop=".feed-bar" className="w-10 shrink-0 !px-0 [&_svg]:!size-5" onClick={() => setCreateOpen(true)} aria-label={t.timeline.create.addPhoto} icon={<Image />} />
        </div>
      </div>

      {/* Scrollable feed */}
      <div ref={scrollRef} className="relative mt-[39px] min-h-0 flex-1 md:mt-[47px] touch-pan-y overflow-y-auto overscroll-x-none">
        {/* New posts arrived while scrolled down: one tap goes back to the top */}
        {newPosts.length > 0 && (
          <div className="pointer-events-none sticky top-[43px] z-sticky flex md:top-[47px] justify-center">
            <button
              onClick={() => {
                scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
                setNewPosts([]);
              }}
              className="pointer-events-auto flex items-center gap-2 rounded-full bg-primary py-1.5 pl-1.5 pr-3.5 text-body-sm font-semibold text-primary-foreground shadow-lg"
            >
              <span className="flex">
                {newPosts.slice(0, 3).map((p, i) => (
                  <CachedAvatar
                    key={p.id}
                    src={p.authorPhotoURL}
                    alt=""
                    fallback={p.authorName.charAt(0).toUpperCase()}
                    className={cn("h-6 w-6 ring-2 ring-primary", i > 0 && "-ml-1.5")}
                    fallbackClassName="bg-muted text-foreground text-[11px] font-bold"
                  />
                ))}
              </span>
              {(newPosts.length === 1 ? t.timeline.state.newPostOne : t.timeline.state.newPosts.replace("{{n}}", String(newPosts.length)))}
              <ArrowUp className="h-4 w-4" aria-hidden />
            </button>
          </div>
        )}
        {/* 600px column; 8px gutters on phones so each card keeps its rounded edge */}
        <div className={cn("max-w-[600px] mx-auto px-2 md:px-0 pt-[43px] md:pt-[47px] pb-32", isAdmin && "md:pb-8")}>
          {toolbar && <div className="mb-3">{toolbar}</div>}
          {loadError && posts.length === 0 ? (
            <div role="alert" className="mt-2 flex flex-col items-center glass-panel px-6 py-10 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-destructive/15 text-destructive-ink">
                <AlertTriangle className="h-6 w-6" aria-hidden />
              </span>
              <p className="mt-3 text-title-sm">{t.timeline.state.errorTitle}</p>
              <p className="mt-1 text-body-sm text-muted-foreground">{t.timeline.state.errorDescription}</p>
              <Button className="mt-4" onClick={() => { setLoading(true); setRetryKey((k) => k + 1); }}>
                {t.timeline.state.retry}
              </Button>
            </div>
          ) : posts.length === 0 ? (
            <div className="mt-2 flex flex-col items-center rounded-[28px] border border-dashed px-6 py-10 text-center">
              <span className="grid h-12 w-12 place-items-center rounded-full bg-muted text-muted-foreground">
                <Newspaper className="h-6 w-6" aria-hidden />
              </span>
              <p className="mt-3 text-title-sm">{t.timeline.state.emptyTitle}</p>
              <p className="mt-1 text-body-sm text-muted-foreground">{t.timeline.state.emptyDescription}</p>
              <Button variant="outline" className="mt-4" onClick={() => setCreateOpen(true)}>
                {t.timeline.state.emptyAction}
              </Button>
            </div>
          ) : (
            <div className="space-y-3 md:space-y-4">
              {posts.map((post) => (
                <div key={post.id} data-post-id={post.id}>
                  <TimelinePostCard post={post} onDeleted={handleDeleted} />
                </div>
              ))}
            </div>
          )}

          <div ref={sentinelRef} className="h-1" />

          {/* Next page: one post-shaped placeholder at the end of the list */}
          {loadingMore && <FeedSkeleton posts={1} className="pt-3 [&_.max-w-\[600px\]]:px-0" />}
        </div>
      </div>

    </div>
  );
}

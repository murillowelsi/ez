import { CloseButton } from "@/components/CloseButton";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, Flame, Loader2, MoreHorizontal, Send, Smile, Trash2 } from "lucide-react";
import { GlassButton } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useIsMobile } from "@/hooks/use-mobile";
import { cn } from "@/lib/utils";
import { addComment, deleteComment, getComments, toggleCommentLike, createActivityNotification } from "@/services/timelineService";
import { getPublicProfiles } from "@/services/usersService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import type { TimelineComment } from "@/types/timeline";
import { useLanguage } from "@/contexts/LanguageContext";
import { fullDateTime, relativeTime } from "./relativeTime";
import { CommentsScreen } from "./CommentsScreen";
import { ListSkeleton } from "@/components/feedback/skeletons";
import { sendFeedPush } from "@/services/feedPush";

interface CommentsDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  postId: string;
  postAuthorId: string;
  onCommentsCountChange: (delta: number) => void;
  /** Shown above the comments when opened away from the post (from Activity) */
  postContext?: { title: string; onViewPost: () => void } | null;
}

interface ReplyingTo {
  commentId: string;
  authorId: string;
  authorName: string;
}

const QUICK_EMOJIS = ["❤️", "🙌", "🔥", "👏", "😢", "😍", "😮", "😂"];

export function CommentsDrawer({ open, onOpenChange, postId, postAuthorId, onCommentsCountChange, postContext }: CommentsDrawerProps) {
  const { user, userRole, isAdmin, displayName, photoURL } = useAuth();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const [comments, setComments] = useState<TimelineComment[]>([]);
  const [loading, setLoading] = useState(false);
  const [text, setText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [replyingTo, setReplyingTo] = useState<ReplyingTo | null>(null);
  const isMobile = useIsMobile();
  const inputRef = useRef<HTMLInputElement>(null);
  const fieldRef = useRef<HTMLTextAreaElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setLoading(true);
    getComments(postId)
      .then(setComments)
      .catch(() => toast({ title: t.common.error, description: t.timeline.comments.loadError, variant: "destructive" }))
      .finally(() => setLoading(false));
  }, [open, postId]);

  // Scroll only the list: scrollIntoView also scrolls every ancestor, including the
  // overflow-hidden sheet while it animates in, which pushed the title and comments
  // out of view and left an empty gap at the bottom
  useEffect(() => {
    const list = listRef.current;
    if (comments.length > 0 && list) {
      list.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
    }
  }, [comments.length]);

  const handleReply = (comment: TimelineComment) => {
    setReplyingTo({ commentId: comment.id, authorId: comment.authorId, authorName: comment.authorName });
    (isMobile ? fieldRef : inputRef).current?.focus();
  };

  const cancelReply = () => {
    setReplyingTo(null);
    setText("");
  };

  const handleCommentLike = async (commentId: string) => {
    if (!user) return;
    const comment = comments.find((c) => c.id === commentId);
    if (!comment) return;
    const isLiked = comment.likedBy.includes(user.uid);
    // Optimistic update
    setComments((prev) =>
      prev.map((c) =>
        c.id === commentId
          ? {
              ...c,
              likedBy: isLiked
                ? c.likedBy.filter((id) => id !== user.uid)
                : [...c.likedBy, user.uid],
            }
          : c
      )
    );
    try {
      await toggleCommentLike(postId, commentId, user.uid, isLiked);
    } catch {
      // Revert on error
      setComments((prev) =>
        prev.map((c) =>
          c.id === commentId
            ? {
                ...c,
                likedBy: isLiked
                  ? [...c.likedBy, user.uid]
                  : c.likedBy.filter((id) => id !== user.uid),
              }
            : c
        )
      );
    }
  };

  const handleSubmit = async () => {
    if (!text.trim() || !user || !userRole) return;
    setSubmitting(true);
    try {
      const authorName = displayName || user.email || "User";
      const newComment = await addComment(
        postId,
        text.trim(),
        user.uid,
        authorName,
        userRole,
        replyingTo ?? undefined,
        photoURL
      );
      setComments((prev) => [...prev, newComment]);
      onCommentsCountChange(1);
      // Collect unique user IDs to notify (post author + all previous commenters + reply target)
      const notifySet = new Set<string>();
      if (postAuthorId !== user.uid) notifySet.add(postAuthorId);
      if (replyingTo && replyingTo.authorId !== user.uid) notifySet.add(replyingTo.authorId);
      // Notify all other users who previously commented on this post
      for (const c of comments) {
        if (c.authorId !== user.uid) notifySet.add(c.authorId);
      }
      for (const uid of notifySet) {
        createActivityNotification(uid, authorName, postId, "comment", user.uid).catch((err) => console.error("[FeedBadge] comment notification failed:", err));
      }
      // Push goes to the post author only (the server checks the comment and skips self)
      if (postAuthorId !== user.uid) sendFeedPush({ postId, kind: "comment", commentId: newComment.id });
      // Notify mentioned users in the comment text
      const mentionMatches = text.trim().match(/@([\w\s]+?)(?=\s@|\s*$|[^a-zA-Z\s])/g);
      if (mentionMatches) {
        const mentionNames = mentionMatches.map((m) => m.slice(1).trim());
        getPublicProfiles().then((allUsers) => {
          for (const mentionName of mentionNames) {
            const mentionedUser = allUsers.find((u) => u.displayName?.toLowerCase() === mentionName.toLowerCase());
            if (mentionedUser && mentionedUser.id !== user.uid && !notifySet.has(mentionedUser.id)) {
              createActivityNotification(mentionedUser.id, authorName, postId, "comment_mention", user.uid).catch(() => null);
              sendFeedPush({ postId, kind: "mention", mentionedUid: mentionedUser.id, commentId: newComment.id });
            }
          }
        }).catch(() => null);
      }
      setText("");
      setReplyingTo(null);
    } catch {
      toast({ title: t.common.error, description: t.timeline.comments.postError, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (commentId: string, authorId: string) => {
    if (!user) return;
    if (user.uid !== authorId && !isAdmin) return;
    try {
      await deleteComment(postId, commentId);
      setComments((prev) => prev.filter((c) => c.id !== commentId));
      onCommentsCountChange(-1);
    } catch {
      toast({ title: t.common.error, description: t.timeline.comments.deleteError, variant: "destructive" });
    }
  };

  const getInitials = (name: string) => name.charAt(0).toUpperCase();

  const topLevel = comments.filter((c) => !c.replyTo);
  const repliesFor = (commentId: string) => comments.filter((c) => c.replyTo?.commentId === commentId);

  const renderComment = (comment: TimelineComment, isReply = false) => {
    const isLiked = user ? comment.likedBy.includes(user.uid) : false;
    const likes = comment.likedBy.length;
    const canDelete = user?.uid === comment.authorId || isAdmin;

    return (
      <div key={comment.id} data-comment={comment.id} className={cn("flex gap-3", isReply && "ml-10 mt-3")}>
        {/* Avatar */}
        <div className="shrink-0">
          <CachedAvatar
            src={comment.authorPhotoURL}
            alt={comment.authorName}
            fallback={getInitials(comment.authorName)}
            className={cn(isReply ? "h-7 w-7" : "h-9 w-9", "ring-2 ring-primary")}
            fallbackClassName="bg-primary text-primary-foreground text-xs font-semibold"
          />
        </div>

        {/* Content */}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="text-sm font-semibold">{comment.authorName}</span>
            <time
              dateTime={comment.createdAt.toISOString()}
              title={fullDateTime(comment.createdAt, language)}
              className="text-xs text-muted-foreground"
            >
              {relativeTime(comment.createdAt, language, t.timeline.time.now)}
            </time>
            {canDelete && (
              <div className="relative -my-1.5 ml-auto">
                <GlassButton
              tint={1}
                  size="sm"
                  className="w-8 !px-0"
                  aria-label={t.common.actions}
                  aria-expanded={menuFor === comment.id}
                  onClick={() => setMenuFor((open) => (open === comment.id ? null : comment.id))}
                  icon={<MoreHorizontal />}
                />
                {menuFor === comment.id && (
                  <div className="absolute right-0 top-full z-10 mt-1">
                    <GlassButton
              tint={1}
                      size="sm"
                      material="tinted"
                      className="bg-destructive text-destructive-foreground"
                      icon={<Trash2 />}
                      iconPosition="start"
                      onClick={() => {
                        setMenuFor(null);
                        handleDelete(comment.id, comment.authorId);
                      }}
                    >
                      {t.timeline.comments.delete}
                    </GlassButton>
                  </div>
                )}
              </div>
            )}
          </div>
          <p className="text-sm text-foreground mt-0.5 wrap-break-word">
            {comment.replyTo && (
              <span className="text-primary font-medium mr-1">@{comment.replyTo.authorName}</span>
            )}
            {comment.text}
          </p>
          {/* Only like and reply under the text; deleting sits in the corner menu */}
          <div className="mt-2 flex items-center gap-2">
            <GlassButton
              tint={1}
              size="sm"
              onClick={() => handleCommentLike(comment.id)}
              aria-pressed={isLiked}
              aria-label={(isLiked ? t.timeline.comments.unlike : t.timeline.comments.like).replace("{{n}}", String(likes))}
              className={cn("min-w-11 !px-3", isLiked && "!text-orange-500")}
            >
              <Flame className={cn(isLiked && "fill-current")} aria-hidden />
              {likes > 0 && <span aria-hidden>{likes}</span>}
            </GlassButton>
            {!isReply && (
              <GlassButton
              tint={1} size="sm" onClick={() => handleReply(comment)}>
                {t.timeline.comments.reply}
              </GlassButton>
            )}
          </div>
        </div>
      </div>
    );
  };

  const context = (
    <>
        {/* Which post these comments belong to, when opened from Activity */}
        {postContext && (
          <div className="shrink-0 mb-5 md:mx-4 md:mb-2 flex items-center gap-3 rounded-xl bg-muted/60 pl-3 pr-1">
            <div className="flex-1 min-w-0 py-2">
              <p className="text-[11px] text-muted-foreground">{t.timeline.comments.onPost}</p>
              <p className="text-sm font-medium truncate">{postContext.title}</p>
            </div>
            <GlassButton tint={1} size="sm" className="shrink-0" onClick={postContext.onViewPost}>
              {t.timeline.comments.viewPost}
              <ChevronRight className="h-4 w-4" aria-hidden />
            </GlassButton>
          </div>
        )}

    </>
  );
  const list = (
    <>
          {loading && comments.length === 0 ? (
            <ListSkeleton rows={3} />
          ) : comments.length === 0 ? (
            <p className="text-center text-sm text-muted-foreground py-8">
              {t.timeline.comments.empty}
            </p>
          ) : (
            topLevel.map((comment) => (
              <div key={comment.id}>
                {renderComment(comment)}
                {repliesFor(comment.id).map((reply) => renderComment(reply, true))}
              </div>
            ))
          )}
    </>
  );
  const placeholder = replyingTo ? t.timeline.comments.replyPlaceholder.replace("{{name}}", replyingTo.authorName) : t.timeline.comments.placeholder;
  const composer = (
    <>
        {/* Reply banner */}
        {replyingTo && (
          <div className="shrink-0 flex items-center justify-between px-4 py-2 bg-muted/50 border-t text-sm">
            <span className="text-muted-foreground">
              {t.timeline.comments.replyingTo} <span className="font-semibold text-foreground">@{replyingTo.authorName}</span>
            </span>
            <CloseButton size="sm" onClick={cancelReply} aria-label={t.timeline.comments.cancelReply} />
          </div>
        )}

        {/* Input */}
        <div className="relative shrink-0 border-t px-4 py-3 flex gap-3 items-center bg-background">
          <CachedAvatar
            src={photoURL}
            alt={t.common.profilePhoto}
            fallback={getInitials(displayName || user?.email || "U")}
            className="h-9 w-9 shrink-0 ring-2 ring-primary"
            fallbackClassName="bg-primary text-primary-foreground text-xs font-semibold"
          />
          <GlassInput
            tint={1}
            ref={inputRef}
            size="lg"
            clearable={false}
            aria-label={t.timeline.comments.placeholder}
            placeholder={placeholder}
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSubmit(); } }}
            autoCorrect="off"
            autoComplete="off"
            spellCheck={false}
            className="glass-grey !w-auto min-w-0 flex-1"
          />
            {/* One button for emojis; they stay out of the way until asked for. The list is drawn inside
                the dialog or sheet: a popover portalled outside it can't be clicked. */}
            <div className="shrink-0">
              <GlassButton
              tint={1}
                className="w-11 !h-11 !px-0 [&_svg]:!size-5"
                onClick={() => setEmojiOpen((v) => !v)}
                aria-expanded={emojiOpen}
                aria-label={t.timeline.comments.emojis}
                icon={<Smile />}
              />
              {emojiOpen && (
                <div className="absolute bottom-full right-4 z-10 mb-1 grid grid-cols-4 gap-1 rounded-2xl border bg-popover p-2 shadow-lg">
                  {QUICK_EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => {
                        setText((prev) => prev + emoji);
                        setEmojiOpen(false);
                        inputRef.current?.focus();
                      }}
                      aria-label={t.timeline.comments.addEmoji.replace("{{emoji}}", emoji)}
                      className="h-11 w-11 flex items-center justify-center rounded-xl text-xl hover:bg-accent"
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}
            </div>
            {text.trim() && (
              <GlassButton
              tint={1}
                material="tinted"
                className="w-11 !h-11 shrink-0 !px-0 bg-primary text-primary-foreground"
                onClick={handleSubmit}
                disabled={submitting}
                aria-label={t.timeline.comments.send}
                icon={submitting ? <Loader2 className="animate-spin" /> : <Send />}
              />
            )}
        </div>
    </>
  );

  // Phone: the same screen as the chat, so the field sits right above the keyboard
  if (isMobile) {
    return (
      <CommentsScreen
        open={open}
        onClose={() => onOpenChange(false)}
        count={comments.length}
        replyingTo={replyingTo}
        onCancelReply={cancelReply}
        text={text}
        onTextChange={setText}
        onSend={handleSubmit}
        sending={submitting}
        placeholder={placeholder}
        emojis={QUICK_EMOJIS}
        fieldRef={fieldRef}
      >
        {context}
        {list}
      </CommentsScreen>
    );
  }

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={t.timeline.comments.title}
      className="h-fit"
      bodyClassName="flex flex-1 flex-col max-h-[calc(100dvh-18rem)]"
      footer={<div className="-mx-4 -mt-3 -mb-2 [&>div]:border-t-0 [&>div]:bg-transparent">{composer}</div>}
    >
      {context}
      <div ref={listRef} className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-2">{list}</div>
    </ResponsiveModal>
  );
}

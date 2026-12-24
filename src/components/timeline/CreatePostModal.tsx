import { CloseButton } from "@/components/CloseButton";
import { GlassTabs } from "@/components/liquid-glass";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AtSign, Camera, ImagePlus, Images, Loader2 } from "lucide-react";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { Button } from "@/components/ui/button";
import { Button as GlassButton } from "@/components/glass/AppButton";
import { Card } from "@/components/ui/card";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { SOFT_BUTTON } from "@/components/admin/dashboard/styles";
import { useIsMobile } from "@/hooks/use-mobile";
import { useVisualViewport } from "@/hooks/useVisualViewport";
import { Switch } from "@/components/liquid-glass/controls/Switch";
import { getPublicProfiles } from "@/services/usersService";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import type { PublicProfile } from "@/types/user";
import type { ComposerResult, PostMention, WorkoutSummary } from "@/types/timeline";
import type { WorkoutType } from "@/types/workout";
import { renderPostImage, uploadPostImage, type PostAspect } from "@/lib/postImages";
import { splitMentions } from "@/utils/mentions";
import { summaryStats } from "@/utils/workoutSummaryStats";
import { WorkoutSummaryCard } from "./WorkoutSummaryCard";
import { ListSkeleton } from "@/components/feedback/skeletons";

interface CreatePostModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (result: ComposerResult) => Promise<void>;
  initialCaption?: string;
  /** Already-uploaded photos (editing a post) */
  initialImageUrls?: string[];
  initialMentions?: PostMention[];
  workoutSummary?: WorkoutSummary;
  title?: string;
  submitLabel?: string;
}

const MAX_PHOTOS = 4;
const DRAFT_KEY = "timeline-post-draft";
const ROUND_BUTTON = "!h-14 !w-14 shrink-0 rounded-full !px-0 [&_svg]:!size-6";

type Photo =
  | { kind: "remote"; id: string; url: string }
  | { kind: "local"; id: string; sourceUrl: string; previewUrl: string };

const newId = () => Math.random().toString(36).slice(2, 10);

/** "@ana" right before the caret → the query being typed, else null */
const mentionQueryAt = (text: string, caret: number) => {
  const before = text.slice(0, caret);
  const match = before.match(/(?:^|\s)@([^\s@]{0,30})$/);
  return match ? { query: match[1], start: caret - match[1].length - 1 } : null;
};

export function CreatePostModal({
  open,
  onOpenChange,
  onSubmit,
  initialCaption,
  initialImageUrls,
  initialMentions,
  workoutSummary,
  title,
  submitLabel,
}: CreatePostModalProps) {
  const { user, displayName, photoURL } = useAuth();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const tc = t.timeline.create;
  const isMobile = useIsMobile();
  const { keyboardOpen } = useVisualViewport(open && isMobile);
  // Editing or a prefilled workout post — those never use the saved draft
  const isEditing = !!initialImageUrls || initialCaption !== undefined;

  const [caption, setCaption] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [aspect, setAspect] = useState<PostAspect>("4:5");
  const [statsOnPhoto, setStatsOnPhoto] = useState(false);
  const [mentions, setMentions] = useState<PostMention[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);

  // Inline @mention autocomplete
  const [users, setUsers] = useState<PublicProfile[]>([]);
  const [mentionQuery, setMentionQuery] = useState<{ query: string; start: number } | null>(null);

  const galleryInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  const authorName = displayName || user?.email || "User";
  const localPhotos = photos.filter((p): p is Extract<Photo, { kind: "local" }> => p.kind === "local");

  const overlayContent = useMemo(() => {
    if (!workoutSummary) return undefined;
    return {
      summary: workoutSummary,
      stats: summaryStats(workoutSummary, t.timeline.summary, language === "pt" ? "pt-BR" : "en"),
      typeLabel: t.workoutMeta.types[workoutSummary.workoutType as WorkoutType] ?? workoutSummary.workoutType,
    };
  }, [workoutSummary, t, language]);

  // Reset / restore when opening
  useEffect(() => {
    if (!open) return;
    setPhotos((initialImageUrls ?? []).map((url) => ({ kind: "remote", id: newId(), url })));
    setMentions(initialMentions ?? []);
    setAspect("4:5");
    setStatsOnPhoto(!!workoutSummary);
    setUploadProgress(null);
    let text = initialCaption ?? "";
    // A plain new post picks up where an unsent one left off
    if (!isEditing && !workoutSummary) {
      try {
        const draft = JSON.parse(localStorage.getItem(DRAFT_KEY) || "null") as { caption: string; mentions: PostMention[] } | null;
        if (draft?.caption) {
          text = draft.caption;
          setMentions(draft.mentions ?? []);
          toast({ title: tc.draftRestored });
        }
      } catch {
        // ignore
      }
    }
    setCaption(text);
    setTimeout(() => textareaRef.current?.focus(), 150);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  // The text grows with what is written, so it never scrolls inside itself (the coloured names lie over it)
  useLayoutEffect(() => {
    const el = textareaRef.current;
    if (!open || !el) return;
    el.style.height = "auto";
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [open, isMobile, caption]);

  // Save the unsent text of a plain new post
  useEffect(() => {
    if (!open || isEditing || workoutSummary) return;
    try {
      if (caption.trim()) localStorage.setItem(DRAFT_KEY, JSON.stringify({ caption, mentions }));
      else localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
  }, [open, caption, mentions, isEditing, workoutSummary]);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Re-render local previews when the format or the stats overlay changes
  const renderKey = `${aspect}|${statsOnPhoto}|${localPhotos.map((p) => p.id).join(",")}`;
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const firstLocalIndex = photos.findIndex((p) => p.kind === "local");
    (async () => {
      const updates = await Promise.all(
        photos.map(async (photo, index) => {
          if (photo.kind !== "local") return photo;
          try {
            const blob = await renderPostImage(photo.sourceUrl, {
              aspect,
              overlay: statsOnPhoto && overlayContent && index === firstLocalIndex ? overlayContent : undefined,
            });
            return { ...photo, previewUrl: URL.createObjectURL(blob) };
          } catch {
            return photo;
          }
        })
      );
      if (!cancelled) setPhotos(updates);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [renderKey, open]);

  const loadUsers = async () => {
    if (users.length) return;
    try {
      const all = await getPublicProfiles();
      setUsers(all.filter((u) => u.id !== user?.uid));
    } catch {
      toast({ title: t.common.error, description: tc.loadUsersError, variant: "destructive" });
    }
  };

  const handleCaptionChange = (value: string, caret: number) => {
    setCaption(value);
    const q = mentionQueryAt(value, caret);
    setMentionQuery(q);
    if (q) loadUsers();
    // Drop tags whose @name was deleted from the text
    setMentions((prev) => prev.filter((m) => value.includes(`@${m.name}`)));
  };

  const insertMention = (u: PublicProfile) => {
    if (!mentionQuery) return;
    const before = caption.slice(0, mentionQuery.start);
    const after = caption.slice(mentionQuery.start + 1 + mentionQuery.query.length);
    const token = `@${u.displayName} `;
    const next = before + token + after;
    setCaption(next);
    setMentions((prev) => (prev.some((m) => m.id === u.id) ? prev : [...prev, { id: u.id, name: u.displayName }]));
    setMentionQuery(null);
    setTimeout(() => {
      const pos = before.length + token.length;
      textareaRef.current?.focus();
      textareaRef.current?.setSelectionRange(pos, pos);
    }, 30);
  };

  const startMention = () => {
    const el = textareaRef.current;
    const caret = el?.selectionStart ?? caption.length;
    const needsSpace = caret > 0 && !/\s/.test(caption[caret - 1]);
    const next = caption.slice(0, caret) + (needsSpace ? " @" : "@") + caption.slice(caret);
    const newCaret = caret + (needsSpace ? 2 : 1);
    handleCaptionChange(next, newCaret);
    setTimeout(() => {
      el?.focus();
      el?.setSelectionRange(newCaret, newCaret);
    }, 30);
  };

  const removeMention = (m: PostMention) => {
    setMentions((prev) => prev.filter((x) => x.id !== m.id));
    setCaption((prev) => prev.replace(`@${m.name} `, "").replace(`@${m.name}`, ""));
  };

  const addFiles = (files: FileList | null) => {
    if (!files) return;
    const room = MAX_PHOTOS - photos.length;
    const picked = Array.from(files)
      .filter((f) => f.type.startsWith("image/"))
      .slice(0, room)
      .map((file) => {
        const sourceUrl = URL.createObjectURL(file);
        return { kind: "local" as const, id: newId(), sourceUrl, previewUrl: sourceUrl };
      });
    if (picked.length) setPhotos((prev) => [...prev, ...picked]);
  };

  const removePhoto = (id: string) => setPhotos((prev) => prev.filter((p) => p.id !== id));

  const filteredUsers = mentionQuery
    ? users
        .filter((u) => u.displayName.toLowerCase().includes(mentionQuery.query.toLowerCase()))
        .slice(0, 6)
    : [];

  const handleSubmit = async () => {
    if (!caption.trim() && photos.length === 0 && !workoutSummary) return;
    setSubmitting(true);
    try {
      // Upload the rendered local photos (in order), reporting overall progress
      const totals = localPhotos.length;
      const progressByPhoto = new Map<string, number>();
      const report = () => {
        if (!totals) return;
        const sum = [...progressByPhoto.values()].reduce((a, b) => a + b, 0);
        setUploadProgress(Math.round((sum / totals) * 100));
      };
      if (totals) setUploadProgress(0);
      const imageUrls = await Promise.all(
        photos.map(async (photo) => {
          if (photo.kind === "remote") return photo.url;
          const blob = await (await fetch(photo.previewUrl)).blob();
          return uploadPostImage(blob, (fraction) => {
            progressByPhoto.set(photo.id, fraction);
            report();
          });
        })
      );
      await onSubmit({ caption: caption.trim(), imageUrls, mentions });
      if (!isEditing) localStorage.removeItem(DRAFT_KEY);
      onOpenChange(false);
    } catch {
      toast({ title: t.common.error, description: tc.createError, variant: "destructive" });
    } finally {
      setSubmitting(false);
      setUploadProgress(null);
    }
  };

  const canPost = (caption.trim().length > 0 || photos.length > 0 || !!workoutSummary) && !submitting;
  const hasLocal = localPhotos.length > 0;

  if (!open) return null;

  const heading = title ?? (workoutSummary ? tc.workoutPost : tc.title);
  const full = photos.length >= MAX_PHOTOS || submitting;
  const textClass = isMobile ? "border-none pt-1.5 text-xl leading-snug" : "rounded-2xl border px-4 py-3 text-[16px] leading-relaxed";
  const photoCard = !workoutSummary && !keyboardOpen;
  const submitContent = (
    <>
      {uploadProgress !== null && (
        <span className="absolute inset-y-0 left-0 bg-black/15 transition-[width] duration-200" style={{ width: `${uploadProgress}%` }} />
      )}
      <span className="relative flex items-center justify-center gap-2">
        {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
        {uploadProgress !== null ? tc.uploading.replace("{{p}}", String(uploadProgress)) : (submitLabel ?? tc.post)}
      </span>
    </>
  );
  const content = (
    <>
        {/* Author + text */}
        <div className={cn("flex gap-3 px-4", isMobile ? "py-3" : "flex-wrap items-center pb-3 pt-1")}>
          <CachedAvatar
            src={photoURL}
            alt={t.common.profilePhoto}
            fallback={authorName.charAt(0).toUpperCase()}
            className="h-11 w-11 shrink-0 ring-2 ring-primary"
            fallbackClassName="bg-primary text-primary-foreground font-bold text-lg"
          />
          <div className={cn("flex-1 min-w-0", !isMobile && "contents")}>
            {/* On a phone the name is in the header */}
            {!isMobile && <p className="flex-1 text-sm font-bold">{authorName}</p>}
            <div className="relative w-full">
              <textarea
                ref={textareaRef}
                value={caption}
                onChange={(e) => handleCaptionChange(e.target.value, e.target.selectionStart ?? e.target.value.length)}
                onSelect={(e) => {
                  const el = e.currentTarget;
                  setMentionQuery(mentionQueryAt(el.value, el.selectionStart ?? el.value.length));
                }}
                placeholder={t.timeline.create.placeholder}
                aria-label={tc.captionLabel}
                rows={isMobile ? 2 : 5}
                data-big-text=""
                className={cn(
                  "block w-full resize-none overflow-hidden bg-transparent outline-hidden placeholder:text-muted-foreground focus:ring-0",
                  textClass,
                  !isMobile && "border-foreground/10 bg-foreground/[0.04] focus:border-primary/60",
                  mentions.length > 0 && "text-transparent caret-foreground"
                )}
              />
              {/* A textarea has one colour only: with someone tagged, the same text is drawn over it, names in gold.
                  Same size and weight, or the lines would break elsewhere. iOS insets a textarea's text by 3px. */}
              {mentions.length > 0 && (
                <div
                  aria-hidden
                  className={cn(
                    "pointer-events-none absolute inset-0 overflow-hidden whitespace-pre-wrap wrap-break-word",
                    textClass,
                    isMobile ? "supports-[-webkit-touch-callout:none]:px-[3px]" : "border-transparent supports-[-webkit-touch-callout:none]:px-[19px]"
                  )}
                >
                  {splitMentions(caption, mentions).map((part, i) => (
                    <span key={i} className={part.mention ? "text-primary-ink" : undefined}>{part.text}</span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* @mention suggestions */}
        <AnimatePresence>
          {mentionQuery && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              className="mx-4 mb-2 rounded-2xl glass-menu overflow-hidden"
            >
              {users.length === 0 ? (
                <ListSkeleton rows={3} className="p-2" />
              ) : filteredUsers.length === 0 ? (
                <p className="text-sm text-muted-foreground px-4 py-3">{tc.noUsers}</p>
              ) : (
                filteredUsers.map((u) => (
                  <button
                    key={u.id}
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => insertMention(u)}
                    className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-foreground/5 text-left"
                  >
                    <CachedAvatar
                      src={u.photoURL}
                      alt={u.displayName}
                      fallback={u.displayName.charAt(0).toUpperCase()}
                      className="h-8 w-8 shrink-0"
                      fallbackClassName="bg-primary text-primary-foreground text-xs font-semibold"
                    />
                    <span className="text-sm font-medium truncate">{u.displayName}</span>
                  </button>
                ))
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Tagged people */}
        {mentions.length > 0 && (
          <div className="px-4 pb-3 flex flex-wrap items-center gap-1.5">
            <span className="text-xs text-muted-foreground mr-1">{tc.tagged}</span>
            {mentions.map((m) => (
              <span key={m.id} className="flex items-center gap-1 rounded-full bg-primary/10 text-primary pl-2.5 pr-1 h-7 text-xs font-medium">
                @{m.name}
                <CloseButton size="xs" onClick={() => removeMention(m)} aria-label={t.common.remove} />
              </span>
            ))}
          </div>
        )}

        {/* Photos */}
        {photos.length > 0 && (
          <div className="px-4 pb-3">
            <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide snap-x">
              {photos.map((photo, index) => (
                <div
                  key={photo.id}
                  className={cn(
                    "relative shrink-0 snap-start overflow-hidden bg-muted",
                    isMobile ? "rounded-[28px]" : "rounded-2xl",
                    !isMobile ? "w-44" : photos.length === 1 ? "w-full" : "w-[72%]",
                    aspect === "1:1" ? "aspect-square" : aspect === "4:5" ? "aspect-4/5" : "aspect-4/5"
                  )}
                >
                  <img
                    src={photo.kind === "remote" ? photo.url : photo.previewUrl}
                    alt=""
                    className={cn("w-full h-full", aspect === "original" && photo.kind === "local" ? "object-contain" : "object-cover")}
                  />
                  {photos.length > 1 && (
                    <span className="absolute top-2 left-2 rounded-full bg-black/55 text-white text-[11px] font-semibold px-2 py-0.5">
                      {index + 1}/{photos.length}
                    </span>
                  )}
                  {!submitting && (
                    <CloseButton size="sm" onClick={() => removePhoto(photo.id)} aria-label={tc.removePhoto} className="!absolute right-2 top-2" />
                  )}
                </div>
              ))}
              {photos.length < MAX_PHOTOS && !isMobile && (
                <button
                  onClick={() => galleryInputRef.current?.click()}
                  className={cn(
                    "shrink-0 rounded-2xl border-2 border-dashed border-border flex flex-col items-center justify-center gap-1 text-muted-foreground hover:text-foreground",
                    "w-28 aspect-4/5"
                  )}
                >
                  <ImagePlus className="h-6 w-6" />
                  <span className="text-[11px]">{photos.length}/{MAX_PHOTOS}</span>
                </button>
              )}
            </div>

            {/* Format + stats overlay (only for new photos) */}
            {hasLocal && (
              <div className="mt-3 space-y-3">
                <div className="flex items-center justify-between gap-3">
                  <span className="text-sm font-medium">{tc.format}</span>
                  <GlassTabs
                    aria-label={tc.format}
                    size="sm"
                    value={aspect}
                    onValueChange={(v) => setAspect(v as PostAspect)}
                    options={(["4:5", "1:1", "original"] as PostAspect[]).map((value) => ({
                      value,
                      label: value === "original" ? tc.formatOriginal : value,
                    }))}
                  />
                </div>
                {overlayContent && (
                  <div className="space-y-1">
                    <Switch label={tc.overlay} labelSide="left" checked={statsOnPhoto} onChange={setStatsOnPhoto} />
                    <p className="text-xs text-muted-foreground">{tc.overlayHint}</p>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Workout card */}
        {workoutSummary && <WorkoutSummaryCard summary={workoutSummary} />}

        {/* Phone, no photos yet: takes the room that is left; only the buttons while typing or below a workout */}
        {isMobile && photos.length === 0 && (
          <div className={cn("flex flex-col gap-3 px-4", workoutSummary ? "pt-4" : "pt-1", photoCard && "flex-1")}>
            {photoCard && (
              <Card className="relative min-h-52 flex-1 overflow-hidden rounded-[28px]">
                <button type="button" disabled={submitting} onClick={() => galleryInputRef.current?.click()} className="absolute inset-0 flex flex-col items-center justify-center gap-4">
                  <span className="flex h-20 w-20 items-center justify-center rounded-full bg-primary/15 text-primary-ink">
                    <ImagePlus className="h-9 w-9" aria-hidden />
                  </span>
                  <span className="text-center">
                    <span className="block text-xl font-bold">{tc.addPhoto}</span>
                    <span className="mt-0.5 block text-sm text-muted-foreground">{tc.maxPhotos.replace("{{n}}", String(MAX_PHOTOS))}</span>
                  </span>
                </button>
              </Card>
            )}
            <div className="flex gap-3">
              <GlassButton type="button" variant="outline" disabled={submitting} onClick={() => cameraInputRef.current?.click()} className="!h-14 min-w-0 flex-1 rounded-full !text-base font-semibold [&_svg]:!size-5">
                <Camera />
                {tc.camera}
              </GlassButton>
              <GlassButton type="button" variant="outline" disabled={submitting} onClick={() => galleryInputRef.current?.click()} className="!h-14 min-w-0 flex-1 rounded-full !text-base font-semibold [&_svg]:!size-5">
                <Images />
                {tc.gallery}
              </GlassButton>
            </div>
          </div>
        )}
    </>
  );
  const fileInputs = (
    <>
      <input
        ref={galleryInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />
    </>
  );

  // Desktop: a centred dialog like the other forms, with the photo actions beside "Post"
  if (!isMobile) {
    return (
      <>
        <ResponsiveModal
          open={open}
          onOpenChange={(next) => !submitting && onOpenChange(next)}
          title={heading}
          className="h-fit"
          bodyClassName="max-h-[calc(100dvh-14rem)] overflow-y-auto pb-2"
          footer={
            <div className="flex items-center gap-2">
              <Button variant="ghost" className={SOFT_BUTTON} disabled={full} onClick={() => galleryInputRef.current?.click()}>
                <Images className="text-primary" />
                {tc.addPhoto}
              </Button>
              <Button variant="ghost" className={SOFT_BUTTON} disabled={submitting} onClick={startMention}>
                <AtSign className="text-primary" />
                {tc.people}
              </Button>
              <Button className="relative ml-auto h-11 overflow-hidden rounded-full px-8" disabled={!canPost} onClick={handleSubmit}>
                {submitContent}
              </Button>
            </div>
          }
        >
          {/* Photos can also be dropped onto the dialog */}
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              if (!full) addFiles(e.dataTransfer.files);
            }}
          >
            {content}
          </div>
        </ResponsiveModal>
        {fileInputs}
      </>
    );
  }

  // Phone: the whole screen, like the workout session (X, title in the middle, one big button)
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={heading}
      data-state="open"
      className="fixed inset-x-0 top-0 z-toast flex h-(--app-vh,100dvh) translate-y-(--app-vv-top,0px) flex-col bg-background after:absolute after:inset-x-0 after:top-full after:h-dvh after:bg-background"
    >
      <header data-glass-layer="" className="relative z-10 shrink-0 pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-lg items-center gap-3 px-4">
          <CloseButton onClick={() => onOpenChange(false)} disabled={submitting} />
          <div className="min-w-0 flex-1 text-center">
            <h2 className="truncate text-sm font-semibold">{heading}</h2>
            <p className="truncate text-xs text-muted-foreground">{authorName}</p>
          </div>
          {/* As wide as the X, so the title stays in the middle */}
          <span aria-hidden className="w-10 shrink-0" />
        </div>
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {/* The room below is inside the scroller, or it would cut a glass button that grows under the finger */}
        <div className="mx-auto flex min-h-full max-w-lg flex-col pb-3">{content}</div>
      </div>

      <div data-glass-layer="" className="relative z-10 shrink-0">
        <div className={cn("mx-auto flex max-w-lg gap-3 px-4", keyboardOpen ? "pb-3" : "pb-[max(0.75rem,env(safe-area-inset-bottom))]")}>
          {!submitting && (
            <>
              <GlassButton type="button" variant="outline" onClick={startMention} aria-label={tc.peopleLabel} className={ROUND_BUTTON}>
                <AtSign />
              </GlassButton>
              {/* More photos; with none yet, these two are in the photo area */}
              {photos.length > 0 && photos.length < MAX_PHOTOS && (
                <>
                  <GlassButton type="button" variant="outline" onClick={() => cameraInputRef.current?.click()} aria-label={tc.camera} className={ROUND_BUTTON}>
                    <Camera />
                  </GlassButton>
                  <GlassButton type="button" variant="outline" onClick={() => galleryInputRef.current?.click()} aria-label={tc.gallery} className={ROUND_BUTTON}>
                    <Images />
                  </GlassButton>
                </>
              )}
            </>
          )}
          {/* Gold only once there is something to publish */}
          <GlassButton
            type="button"
            variant={canPost || submitting ? "default" : "outline"}
            onClick={handleSubmit}
            disabled={!canPost}
            className="relative !h-14 min-w-0 flex-1 overflow-hidden rounded-full !text-lg font-bold"
          >
            {submitContent}
          </GlassButton>
        </div>
      </div>

      {fileInputs}
    </div>
  );
}

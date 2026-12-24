import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { ActionMenu } from "@/components/ui/action-menu";
import { CloseButton } from "@/components/CloseButton";
import { GlassTabs } from "@/components/liquid-glass";
import { Button } from "@/components/glass/AppButton";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { copyImage, renderPostImage, renderStoryImage, shareOrDownloadImage, uploadPostImage, type ShareImageFormat } from "@/lib/postImages";
import { createTimelinePost } from "@/services/timelineService";
import type { WorkoutSummary } from "@/types/timeline";
import { Camera, Check, Contrast, Copy, ImagePlus, Images, LayoutGrid, Loader2, Share2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  summary: WorkoutSummary;
  /** The athlete already posted this workout on the feed */
  alreadyPosted?: boolean;
  /** The finished workout, to post it on the feed; omit when it is already a post (sharing from the feed) */
  assignmentId?: string;
  onPosted?: () => void;
  /** Photo of the post being shared: starts the image with it (can still be changed) */
  initialPhotoUrl?: string;
}

/**
 * One place to share a finished workout, at any time: post it on the feed
 * (again, if they skipped it earlier) or create an image for other apps.
 */
const ShareWorkoutSheet = ({ open, onOpenChange, summary, alreadyPosted, assignmentId, onPosted, initialPhotoUrl }: Props) => {
  const { t, language } = useLanguage();
  const { user, displayName, photoURL, userRole } = useAuth();
  const ts = t.athlete.share;
  const { toast } = useToast();
  const isMobile = useIsMobile();
  const [format, setFormat] = useState<ShareImageFormat>("story");
  const [inverted, setInverted] = useState(false);
  const [copied, setCopied] = useState(false);
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);
  const [caption, setCaption] = useState("");
  const [posting, setPosting] = useState(false);
  const [preview, setPreview] = useState<{ url: string; blob: Blob } | null>(null);
  const [rendering, setRendering] = useState(false);
  const galleryRef = useRef<HTMLInputElement>(null);
  const cameraRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) {
      setPhotoUrl(null);
      setPreview(null);
      setCaption("");
    } else {
      setPhotoUrl(initialPhotoUrl ?? null);
      setInverted(!!summary.dark);
    }
  }, [open, initialPhotoUrl, summary.dark]);

  // Live preview of the final image: photo + workout stats on top
  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    setRendering(true);
    renderStoryImage({
      summary,
      photoUrl: photoUrl ?? undefined,
      labels: t.timeline.summary,
      locale: language === "pt" ? "pt-BR" : "en",
      inverted,
      format,
    })
      .then((blob) => {
        if (cancelled) return;
        setPreview((prev) => {
          if (prev) URL.revokeObjectURL(prev.url);
          return { url: URL.createObjectURL(blob), blob };
        });
      })
      .catch(() => {})
      .finally(() => !cancelled && setRendering(false));
    return () => {
      cancelled = true;
    };
  }, [open, summary, photoUrl, format, inverted, t, language]);

  const handleImage = async () => {
    if (!preview) return;
    setGenerating(true);
    try {
      const result = await shareOrDownloadImage(preview.blob, `ez-${format}.png`, summary.workoutName);
      if (result === "downloaded") toast({ title: t.timeline.post.storySaved });
    } catch {
      toast({ title: t.common.error, description: t.timeline.post.storyError, variant: "destructive" });
    } finally {
      setGenerating(false);
    }
  };

  // What is on the preview is what goes on the feed: the card in these colours, or the photo with the numbers on it
  const handlePost = async () => {
    if (!user || !assignmentId) return;
    setPosting(true);
    try {
      const imageUrls = photoUrl
        ? [
            await uploadPostImage(
              await renderPostImage(photoUrl, {
                aspect: "4:5",
                overlay: { summary, labels: t.timeline.summary, locale: language === "pt" ? "pt-BR" : "en" },
              })
            ),
          ]
        : [];
      await createTimelinePost(
        { caption: caption.trim(), imageUrls, mentions: [], workoutSummary: { ...summary, dark: inverted }, assignmentId },
        user.uid,
        displayName || user.email || "Athlete",
        userRole ?? "athlete",
        photoURL
      );
      toast({ title: t.timeline.postShared });
      onOpenChange(false);
      onPosted?.();
    } catch (error) {
      console.error("Error posting workout:", error);
      toast({ title: t.common.error, description: t.timeline.create.createError, variant: "destructive" });
    } finally {
      setPosting(false);
    }
  };

  const handleCopy = async () => {
    if (!preview) return;
    if (!(await copyImage(preview.blob))) return handleImage();
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
    toast({ title: ts.copied, description: ts.copiedHint });
  };

  const sticker = format === "sticker";
  const photoButton = (onClick?: () => void) => (
    <Button type="button" variant="outline" size="icon" onClick={onClick} aria-label={photoUrl ? ts.changePhoto : ts.addPhoto}>
      <ImagePlus />
    </Button>
  );
  const bigButton = "!h-14 min-w-0 flex-1 rounded-full !text-base font-bold max-[359px]:!px-2 max-[359px]:[&_svg]:hidden";

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={ts.title}
      footer={
        <div className="flex w-full gap-3">
          {assignmentId && !sticker && (
            <Button type="button" variant="outline" className={bigButton} onClick={handlePost} disabled={posting} aria-label={alreadyPosted ? ts.postAgain : ts.postToFeed}>
              {posting ? <Loader2 className="animate-spin" /> : alreadyPosted ? <Check className="text-success-ink" strokeWidth={3} /> : <LayoutGrid />}
              {ts.feed}
            </Button>
          )}
          <Button type="button" variant={sticker ? "outline" : "default"} className={bigButton} onClick={handleImage} disabled={generating || !preview} aria-label={ts.shareImage}>
            {generating ? <Loader2 className="animate-spin" /> : <Share2 />}
            {ts.button}
          </Button>
          {sticker && (
            <Button type="button" className={bigButton} onClick={handleCopy} disabled={!preview}>
              {copied ? <Check strokeWidth={3} /> : <Copy />}
              {ts.copy}
            </Button>
          )}
        </div>
      }
    >
      <div className="flex flex-col items-center gap-4 pb-1">
        {/* The image as it will be shared; the numbers are on it, so they are not repeated around it */}
        <div
          className={cn(
            "relative overflow-hidden rounded-3xl bg-muted shadow-lg",
            assignmentId ? "h-[clamp(12rem,calc(100dvh-26rem),30rem)]" : "h-[clamp(14rem,calc(100dvh-20rem),30rem)]",
            format === "story" ? "aspect-9/16" : "aspect-4/5",
            // Something behind the transparent image, so its letters can be seen
            sticker && (inverted ? "bg-[repeating-conic-gradient(#e4e4e4_0_25%,#f4f4f4_0_50%)] bg-size-[28px_28px]" : "bg-[repeating-conic-gradient(#3a3b3d_0_25%,#4a4b4d_0_50%)] bg-size-[28px_28px]")
          )}
        >
          {preview && <img src={preview.url} alt={summary.workoutName} className={cn("h-full w-full", sticker ? "object-contain p-6" : "object-cover")} />}
          {rendering && !preview && (
            <div role="status" className="absolute inset-0 bg-muted motion-safe:animate-pulse">
              <span className="sr-only">{t.common.loading}</span>
            </div>
          )}
          {photoUrl && !sticker && (
            <CloseButton size="sm" onClick={() => setPhotoUrl(null)} aria-label={t.timeline.create.removePhoto} className="!absolute right-2 top-2" />
          )}
        </div>

        <div className="flex w-full max-w-sm items-center gap-2">
          <GlassTabs
            size="lg"
            className="!flex min-w-0 flex-1 [&>:not(canvas):not(svg)]:min-w-0 [&>:not(canvas):not(svg)]:flex-1 [&>:not(canvas):not(svg)]:!px-0 max-[359px]:[&>*]:!text-xs"
            aria-label={t.timeline.create.format}
            value={format}
            onValueChange={(v) => setFormat(v as ShareImageFormat)}
            options={[
              { value: "story", label: ts.formatStory },
              { value: "post", label: ts.formatPost },
              { value: "sticker", label: ts.formatSticker },
            ]}
          />
          {/* On a photo the letters are always white */}
          {(sticker || !photoUrl) && (
            <Button type="button" variant="outline" size="icon" onClick={() => setInverted((v) => !v)} aria-pressed={inverted} aria-label={ts.invert}>
              <Contrast className={cn("transition-transform", inverted && "rotate-180")} />
            </Button>
          )}
          {!sticker &&
            (isMobile ? (
              <ActionMenu
                title={photoUrl ? ts.changePhoto : ts.addPhoto}
                items={[
                  { icon: Camera, label: t.timeline.create.camera, onClick: () => cameraRef.current?.click() },
                  { icon: Images, label: t.timeline.create.gallery, onClick: () => galleryRef.current?.click() },
                ]}
              >
                {photoButton()}
              </ActionMenu>
            ) : (
              photoButton(() => galleryRef.current?.click())
            ))}
        </div>

        {assignmentId && !sticker && (
          <Input
            aria-label={ts.captionPlaceholder}
            placeholder={ts.captionPlaceholder}
            maxLength={500}
            enterKeyHint="done"
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
            className="w-full max-w-sm"
          />
        )}
      </div>

      {[galleryRef, cameraRef].map((ref, i) => (
        <input
          key={i}
          ref={ref}
          type="file"
          accept="image/*"
          {...(ref === cameraRef ? { capture: "environment" as const } : {})}
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) setPhotoUrl(URL.createObjectURL(file));
            e.target.value = "";
          }}
        />
      ))}
    </ResponsiveModal>
  );
};

export default ShareWorkoutSheet;

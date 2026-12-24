import type { CSSProperties } from "react";
import { Youtube } from "lucide-react";
import YouTubeFacade from "@/components/YouTubeFacade";
import { landingSecondary } from "@/components/landingButtons";
import { SectionHeading } from "@/components/SectionHeading";
import { SkeletonFrame } from "@/components/feedback/skeletons";
import { Skeleton } from "@/components/ui/skeleton";
import { useLanguage } from "@/contexts/LanguageContext";
import { useLatestYouTubeVideo } from "@/hooks/useLatestYouTubeVideo";

const CHANNEL_URL = "https://www.youtube.com/@edgarzanin";
/** Playlist YouTube keeps with the channel's full videos, newest first (same one api/youtube-latest.js reads) */
const VIDEOS_PLAYLIST_ID = "UULFfraTOODwkSAJSWz1R47g_g";

/**
 * Home: preview of the latest video on the coach's channel (thumbnail only;
 * the player loads on tap, via youtube-nocookie). When we could not find out which
 * video is the latest, the player itself opens the newest one of the channel.
 */
const LatestVideoSection = () => {
  const { t } = useLanguage();
  const { video, loading } = useLatestYouTubeVideo();

  const channelButton = (
    <a href={CHANNEL_URL} target="_blank" rel="noopener noreferrer" className={`${landingSecondary} max-md:w-full`}>
      <Youtube className="h-5 w-5 shrink-0" aria-hidden />
      {t.youtube.watchOnYouTube}
    </a>
  );

  return (
    <section className="border-t bg-background py-14 md:py-20" aria-labelledby="latest-video-title">
      <div className="container mx-auto grid max-w-6xl items-center gap-6 px-4 md:px-6 md:grid-cols-[2fr_3fr] md:gap-14">
        <div>
          <SectionHeading align="left" id="latest-video-title" title={t.youtube.title} highlight={t.youtube.titleHighlight} subtitle={t.youtube.subtitle} />
          <div className="-mt-2 hidden md:block">{channelButton}</div>
        </div>
        <div>
        <div className="aspect-video w-full overflow-hidden rounded-2xl border bg-card" style={video ? undefined : ({ "--cover-y": "8%" } as CSSProperties)}>
          {loading ? (
            <SkeletonFrame className="h-full w-full" label={t.youtube.loading}>
              <Skeleton className="aspect-video w-full rounded-none" />
            </SkeletonFrame>
          ) : (
            <YouTubeFacade
              key={video?.videoId ?? "newest"}
              videoId={video?.videoId}
              title={video?.title ?? ""}
              thumbnail={video ? undefined : "/images/landing/race.webp"}
              list={video ? undefined : VIDEOS_PLAYLIST_ID}
              hideTitle
            />
          )}
        </div>
        {/* Below the frame, not over it: the covers already carry their own lettering */}
        {video?.title && <p className="mt-4 font-semibold md:text-lg">{video.title}</p>}
        </div>
        <div className="md:hidden">{channelButton}</div>
      </div>
    </section>
  );
};

export default LatestVideoSection;

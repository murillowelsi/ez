import { ExerciseAnimation } from "@/components/workout/ExerciseAnimation";
import { ExerciseFrames } from "@/components/workout/ExerciseFrames";
import { openRepsFor, openRepsStill } from "@/data/openReps";
import { cn } from "@/lib/utils";
import { getYouTubeThumbnail, getYouTubeVideoId, type Exercise, type WorkoutExercise } from "@/types/exercise";
import { Dumbbell, Play } from "lucide-react";

/** What there is to show of an exercise: our animation, else two photos, a GIF or a video */
export function exerciseMedia(item: WorkoutExercise, exercise?: Exercise) {
  const videoUrl = exercise?.videoUrl || item.exerciseVideoUrl;
  const videoId = videoUrl ? getYouTubeVideoId(videoUrl) : null;
  const animation = openRepsFor({ videoUrl, exerciseId: item.exerciseId, exerciseDbId: exercise?.exerciseDbId });
  const frames = exercise?.imageUrls ?? item.exerciseImageUrls ?? [];
  const gif = exercise?.gifUrl || item.exerciseGifUrl;
  return {
    animation,
    frames,
    gif,
    videoId,
    still: animation ? openRepsStill(animation) : gif || frames[0] || (videoId ? getYouTubeThumbnail(videoId) : null),
  };
}

type Media = ReturnType<typeof exerciseMedia>;

/** The movement, filling its box. A video shows its cover until `playing`. */
export function ExerciseMedia({ media, alt, playing, className }: { media: Media; alt: string; playing?: boolean; className?: string }) {
  const { animation, frames, gif, videoId, still } = media;
  if (animation) return <ExerciseAnimation id={animation} alt={alt} className={className} />;
  if (frames.length > 1) return <ExerciseFrames images={frames} alt={alt} className={className} />;
  if (gif) return <img src={gif} alt={alt} className={cn("bg-white object-contain", className)} />;
  if (videoId && playing)
    return (
      <iframe
        src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&playsinline=1&rel=0&modestbranding=1`}
        title={alt}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
        allowFullScreen
        className={className}
      />
    );
  if (still)
    return (
      <div className={cn("relative overflow-hidden bg-black", className)}>
        <img src={still} alt={alt} className="h-full w-full object-cover" />
        <span className="absolute inset-0 m-auto flex h-14 w-14 items-center justify-center rounded-full bg-black/60">
          <Play className="h-6 w-6 translate-x-0.5 fill-white text-white" />
        </span>
      </div>
    );
  return (
    <div className={cn("flex items-center justify-center bg-muted", className)}>
      <Dumbbell className="h-12 w-12 text-muted-foreground" aria-hidden />
    </div>
  );
}

/** Small square picture for lists */
export function ExerciseThumb({ media, className }: { media: Media; className?: string }) {
  return (
    <span className={cn("flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl", media.animation ? "bg-neutral-200" : "bg-muted", className)}>
      {media.still ? (
        <img src={media.still} alt="" loading="lazy" className={cn("h-full w-full", media.animation ? "object-contain" : "object-cover")} />
      ) : (
        <Dumbbell className="h-5 w-5 text-muted-foreground" aria-hidden />
      )}
    </span>
  );
}

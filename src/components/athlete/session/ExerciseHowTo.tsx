import { ExerciseMedia, exerciseMedia } from "@/components/athlete/session/ExerciseMedia";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useLanguage } from "@/contexts/LanguageContext";
import { exerciseInstructions, workoutExerciseTitle } from "@/data/openReps";
import { cn } from "@/lib/utils";
import type { Exercise, WorkoutExercise } from "@/types/exercise";

/** How to do an exercise: the movement, the coach's note and the steps */
export function ExerciseHowTo({ open, onOpenChange, item, exercise, target }: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  item: WorkoutExercise;
  exercise?: Exercise;
  /** What to do: "3 × 10 reps · 90s rest" */
  target?: string;
}) {
  const { t, language } = useLanguage();
  const media = exerciseMedia(item, exercise);
  const name = workoutExerciseTitle(item, exercise, language) || t.athlete.session.exerciseFallback;
  const instructions = exerciseInstructions(media.animation, language, exercise?.instructions || item.exerciseInstructions, exercise);
  const muscles = exercise?.muscleGroups || item.exerciseMuscleGroups || [];
  const isVideo = !media.animation && !media.gif && media.frames.length < 2 && media.videoId;

  return (
    <ResponsiveModal open={open} onOpenChange={onOpenChange} title={name} description={target}>
      <div className="space-y-4">
        <ExerciseMedia media={media} alt={name} playing className={cn("w-full rounded-2xl", isVideo ? "aspect-video" : "aspect-square max-h-[45dvh]")} />
        {item.notes?.trim() && <p className="rounded-2xl bg-primary/10 px-3 py-2 text-sm whitespace-pre-wrap">{item.notes}</p>}
        {instructions && <p className="text-base leading-relaxed whitespace-pre-wrap">{instructions}</p>}
        {muscles.length > 0 && (
          <p className="text-sm text-muted-foreground">{muscles.map((mg) => t.workout.muscleGroups[mg] || mg).join(" · ")}</p>
        )}
      </div>
    </ResponsiveModal>
  );
}

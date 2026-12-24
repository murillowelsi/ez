import { StrengthIcon } from "@/components/icons/sport-icons";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CalendarDays, ChevronRight, Loader2, Play } from "lucide-react";
import { BackButton } from "@/components/BackButton";
import { ListSkeleton } from "@/components/feedback/skeletons";
import { GlassTabs } from "@/components/liquid-glass";
import { ListItemCard } from "@/components/shared/ListItemCard";
import { Button } from "@/components/ui/button";
import { ModalActions } from "@/components/ui/modal-actions";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { ANIMATION_BACKDROP } from "@/components/workout/ExerciseAnimation";
import { ExerciseFrames } from "@/components/workout/ExerciseFrames";
import { openRepsFor, openRepsStill, workoutExerciseTitle } from "@/data/openReps";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import { isSuggestedWorkoutId, suggestStrengthWorkouts, type SuggestedEquipment } from "@/data/suggestedWorkouts";
import { useToast } from "@/hooks/use-toast";
import { formatDate } from "@/lib/dates";
import { formatRest } from "@/lib/formatRest";
import { createSelfLoggedAssignment } from "@/services/workoutAssignmentsService";
import type { WorkoutExercise } from "@/types/exercise";
import type { Workout } from "@/types/workout";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { estimateWorkoutDurationSec } from "@/utils/workoutDuration";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  athleteId: string;
  date: Date;
  assignments: AssignmentWithWorkout[];
  /** Workouts still loading (opened from the top bar before they're fetched) */
  loading?: boolean;
}

const animationOf = (exercise: WorkoutExercise) =>
  openRepsFor({ videoUrl: exercise.exerciseVideoUrl, exerciseId: exercise.exerciseId });

interface WorkoutOption {
  workout: Workout;
  lastCompletedAt: Date | null;
  lastScheduledAt: Date;
}

// Lets the athlete train on a day the coach didn't schedule: a ready-made workout,
// or one of the coach's again. Then jumps straight into the session.
const LogExtraWorkoutSheet = ({ open, onOpenChange, athleteId, date, assignments, loading = false }: Props) => {
  const { t, language } = useLanguage();
  const th = t.athlete.home;
  const { toast } = useToast();
  const navigate = useNavigate();
  const [creating, setCreating] = useState(false);
  const [source, setSource] = useState("suggested");
  const [picked, setPicked] = useState<Workout | null>(null);

  const suggestions = useMemo(() => suggestStrengthWorkouts(assignments, date, language), [assignments, date, language]);

  const fromCoach = useMemo(() => {
    const byWorkout = new Map<string, WorkoutOption>();
    for (const a of assignments) {
      if (a.workout.type !== "strength" || isSuggestedWorkoutId(a.workoutId)) continue;
      const current = byWorkout.get(a.workoutId);
      const completedAt = a.completedAt ?? null;
      if (!current) {
        byWorkout.set(a.workoutId, { workout: a.workout, lastCompletedAt: completedAt, lastScheduledAt: a.scheduledDate });
        continue;
      }
      if (completedAt && (!current.lastCompletedAt || completedAt > current.lastCompletedAt)) {
        current.lastCompletedAt = completedAt;
      }
      if (a.scheduledDate > current.lastScheduledAt) current.lastScheduledAt = a.scheduledDate;
    }
    // Most recently scheduled first — usually the current training block
    return [...byWorkout.values()].sort((a, b) => b.lastScheduledAt.getTime() - a.lastScheduledAt.getTime());
  }, [assignments]);

  const showCoach = source === "coach" && fromCoach.length > 0;

  const handleOpenChange = (next: boolean) => {
    if (!next) {
      setPicked(null);
      setSource("suggested");
    }
    onOpenChange(next);
  };

  const handleStart = async () => {
    if (!picked) return;
    setCreating(true);
    try {
      const id = await createSelfLoggedAssignment(picked.id, athleteId, date);
      handleOpenChange(false);
      navigate(`/athlete/workout/${id}/session`);
    } catch (error) {
      console.error("Error logging extra session:", error);
      toast({ title: t.common.error, description: th.logExtraError, variant: "destructive" });
    } finally {
      setCreating(false);
    }
  };

  const equipmentLabel: Record<SuggestedEquipment, string> = {
    none: th.logExtraNoEquipment,
    dumbbells: th.logExtraDumbbells,
    gym: th.logExtraGym,
  };

  const size = (workout: Workout) => {
    const minutes =
      suggestions.find((s) => s.workout.id === workout.id)?.minutes ?? Math.round(estimateWorkoutDurationSec(workout) / 60);
    return [`${workout.exercises?.length ?? 0} ${th.exercises}`, minutes > 0 && `~${minutes} min`].filter(Boolean).join(" · ");
  };

  const row = (workout: Workout, subtitle: string, recommended = false) => (
    <ListItemCard
      key={workout.id}
      onClick={() => setPicked(workout)}
      compact
      icon={<StrengthIcon className="h-[26px] w-[26px]" />}
      iconStyle={{ backgroundColor: "hsl(var(--sport-strength) / 0.14)", color: "hsl(var(--sport-strength))" }}
      title={workout.name}
      subtitle={
        <>
          {recommended && <span className="block font-semibold text-primary-ink">{th.logExtraRecommended}</span>}
          {subtitle}
        </>
      }
      right={<ChevronRight className="h-5 w-5 text-muted-foreground" />}
    />
  );

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={handleOpenChange}
      title={picked ? picked.name : th.logExtraTitle}
      description={picked ? size(picked) : th.logExtraDescription}
      footer={
        picked && (
          <div className="flex gap-2">
            <BackButton onClick={() => setPicked(null)} />
            <ModalActions className="flex-1">
              <Button onClick={handleStart} disabled={creating}>
                {creating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Play className="h-4 w-4" />}
                {th.logExtraStart}
              </Button>
            </ModalActions>
          </div>
        )
      }
    >
      {/* The session is logged on this day — make it unmissable */}
      <p className="mb-3 flex items-center gap-1.5 text-sm font-semibold text-primary-ink">
        <CalendarDays className="h-4 w-4 shrink-0" />
        <span className="inline-block first-letter:uppercase">{formatDate(date, "weekday", language)}</span>
      </p>

      {picked ? (
        <ol className="space-y-4">
          {picked.exercises?.map((exercise) => (
            <li key={exercise.id} className="flex gap-3">
              {animationOf(exercise) ? (
                <img
                  src={openRepsStill(animationOf(exercise)!)}
                  alt=""
                  loading="lazy"
                  className={cn("aspect-[3/2] w-24 shrink-0 self-start rounded-xl object-contain", ANIMATION_BACKDROP)}
                />
              ) : exercise.exerciseImageUrls?.length ? (
                <ExerciseFrames images={exercise.exerciseImageUrls} alt="" className="aspect-[3/2] w-24 shrink-0 self-start rounded-xl" />
              ) : (
                <span className="grid aspect-[3/2] w-24 shrink-0 place-items-center rounded-xl bg-muted text-muted-foreground">
                  <StrengthIcon className="h-[26px] w-[26px]" aria-hidden />
                </span>
              )}
              <div className="min-w-0 flex-1">
                <p className="text-[15px] font-semibold leading-tight">{workoutExerciseTitle(exercise, undefined, language)}</p>
                <p className="mt-0.5 text-[13px] font-medium tabular-nums text-primary-ink">
                  {`${exercise.sets} × ${exercise.reps ?? "10"}`}
                  {exercise.restSeconds > 0 && ` · ${formatRest(exercise.restSeconds)} ${th.logExtraRest}`}
                </p>
                {isSuggestedWorkoutId(picked.id) && (
                  <p className="mt-1 text-[13px] leading-snug text-muted-foreground">{exercise.exerciseInstructions}</p>
                )}
              </div>
            </li>
          ))}
        </ol>
      ) : loading ? (
        <ListSkeleton rows={4} />
      ) : (
        <div className="space-y-2">
          {fromCoach.length > 0 && (
            <GlassTabs
              aria-label={th.logExtraTitle}
              className="!mb-3 !flex w-full [&>:not(canvas):not(svg)]:flex-1"
              value={source}
              onValueChange={setSource}
              options={[
                { value: "suggested", label: th.logExtraSuggested },
                { value: "coach", label: th.logExtraFromCoach },
              ]}
            />
          )}
          {showCoach
            ? fromCoach.map(({ workout, lastCompletedAt }) =>
                row(
                  workout,
                  `${size(workout)} · ${
                    lastCompletedAt
                      ? th.logExtraLastDone.replace("{{date}}", formatDate(lastCompletedAt, "short", language))
                      : th.logExtraNeverDone
                  }`
                )
              )
            : suggestions.map(({ workout, equipment }, i) => row(workout, `${size(workout)} · ${equipmentLabel[equipment]}`, i === 0))}
          {!showCoach && <p className="px-1 pt-2 text-xs text-muted-foreground">{th.logExtraNote}</p>}
        </div>
      )}
    </ResponsiveModal>
  );
};

export default LogExtraWorkoutSheet;

import { Card } from "@/components/ui/card";
import { nameInWorkout } from "@/data/openReps";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { ExerciseThumb, exerciseMedia } from "@/components/athlete/session/ExerciseMedia";
import type { AssignmentWithWorkout, SetProgressData } from "@/types/workoutAssignment";
import {
  buildBestByExercise,
  computeStrengthVolume,
  isPersonalRecord,
} from "@/utils/strengthStats";
import { formatDuration } from "@/utils/workoutSummaryStats";
import { Ban, Flame, MessageSquareQuote, Sparkles, Trophy } from "lucide-react";
import { useMemo } from "react";

interface Props {
  assignment: AssignmentWithWorkout;
  /** The athlete's other assignments, to flag personal records */
  history?: AssignmentWithWorkout[];
  /** Hide the per-set table (e.g. a compact card) */
  compact?: boolean;
  /** Hide the time / volume / sets tiles and the "extra" line when the page already shows them */
  hideStats?: boolean;
  /** Coach view: say so explicitly when the athlete left no RPE / note */
  showMissingFeedback?: boolean;
  className?: string;
}

const effortColor = (rpe: number) =>
  rpe >= 9 ? "bg-destructive-ink/15 text-destructive-ink" : rpe >= 7 ? "bg-warning-ink/15 text-warning-ink" : "bg-success-ink/15 text-success-ink";

/**
 * What the athlete actually did: effort (RPE), their note for the coach,
 * skipped / extra state and — for strength — every set with load, reps,
 * warm-ups and personal records.
 */
export function SessionResults({ assignment, history = [], compact, hideStats, showMissingFeedback = true, className }: Props) {
  const { t, language } = useLanguage();
  const tr = t.admin.results;
  const locale = language === "pt" ? "pt-BR" : "en";
  const { workout } = assignment;
  const isStrength = workout.type === "strength";

  // PRs are measured against sessions completed before this one
  const best = useMemo(() => {
    const finishedAt = assignment.completedAt?.getTime() ?? Date.now();
    return buildBestByExercise(
      history.filter((a) => a.id !== assignment.id && a.completedAt && a.completedAt.getTime() < finishedAt)
    );
  }, [history, assignment]);

  const progress = assignment.progressData ?? [];
  const allSets = progress.flatMap((p) => p.sets);
  const { volume } = computeStrengthVolume(progress);
  const nameOf = (exerciseId: string) =>
    nameInWorkout(workout, exerciseId) || "—";
  const mediaOf = (exerciseId: string) => {
    const item = workout.exercises?.find((e) => e.exerciseId === exerciseId);
    return item ? exerciseMedia(item, item.exercise) : null;
  };

  const hasFeedback = assignment.rpe !== undefined || !!assignment.athleteNotes;

  return (
    <div className={cn("space-y-3", className)}>
      {assignment.selfLogged && !hideStats && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          <Sparkles className="h-3.5 w-3.5 text-primary" />
          {tr.extra}
        </p>
      )}
      {assignment.activityData?.device && !hideStats && (
        <p className="text-xs text-muted-foreground">{t.athlete.activity.fromDevice.replace("{{device}}", assignment.activityData.device)}</p>
      )}

      {assignment.skipped ? (
        <div className="flex items-center gap-2 rounded-xl bg-muted p-3 text-sm">
          <Ban className="h-4 w-4 text-muted-foreground" />
          {tr.skipped}
        </div>
      ) : !assignment.completedAt ? (
        <p className="text-sm text-muted-foreground">{tr.notDone}</p>
      ) : (
        <>
          {/* Effort + note */}
          {hasFeedback ? (
            <Card className="space-y-2 px-5 py-4">
              {assignment.rpe !== undefined && (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-muted-foreground">{tr.effort}</span>
                  <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold", effortColor(assignment.rpe))}>
                    <Flame className="h-3 w-3" />
                    {tr.effortValue.replace("{{n}}", String(assignment.rpe))}
                  </span>
                </div>
              )}
              {assignment.athleteNotes && (
                <div className="flex gap-2">
                  <MessageSquareQuote className="h-4 w-4 shrink-0 text-primary mt-0.5" />
                  <p className="text-sm whitespace-pre-wrap">
                    <span className="sr-only">{tr.note}: </span>
                    {assignment.athleteNotes}
                  </p>
                </div>
              )}
            </Card>
          ) : (
            showMissingFeedback && <p className="text-xs text-muted-foreground">{tr.noFeedback}</p>
          )}

          {/* Strength summary + sets */}
          {isStrength && progress.length > 0 && (
            <>
              {!hideStats && <div className="grid grid-cols-3 gap-2">
                {[
                  { label: tr.time, value: assignment.totalTime ? formatDuration(assignment.totalTime) : "—" },
                  { label: tr.volume, value: volume > 0 ? `${Math.round(volume).toLocaleString(locale)} kg` : "—" },
                  {
                    label: t.athlete.activity.metrics.sets,
                    value: tr.setsSummary
                      .replace("{{done}}", String(allSets.filter((s) => s.completed).length))
                      .replace("{{total}}", String(allSets.length)),
                  },
                ].map((stat) => (
                  <div key={stat.label} className="rounded-xl bg-muted/50 p-2.5">
                    <p className="text-xs text-muted-foreground font-semibold">{stat.label}</p>
                    <p className="text-sm font-bold tabular-nums mt-0.5">{stat.value}</p>
                  </div>
                ))}
              </div>}

              {!compact && (
                <Card className="px-5 py-1.5">
                  <ul className="divide-y divide-border/60">
                    {progress.map((ex, i) => (
                      <ExerciseRow
                        key={i}
                        name={nameOf(ex.exerciseId)}
                        media={mediaOf(ex.exerciseId)}
                        sets={ex.sets}
                        isRecord={(set) => isPersonalRecord(set, best.get(ex.exerciseId))}
                      />
                    ))}
                  </ul>
                </Card>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}

const sameSet = (a: SetProgressData, b: SetProgressData) =>
  a.reps === b.reps && a.weight === b.weight && a.completed === b.completed;

/**
 * One exercise on one or two lines: "3 × 15" when every working set was the same, else a chip per set.
 * Trophy = personal record, "A" = warm-up, struck through = not done.
 */
function ExerciseRow({ name, media, sets, isRecord }: {
  name: string;
  media: ReturnType<typeof exerciseMedia> | null;
  sets: SetProgressData[];
  isRecord: (set: SetProgressData) => boolean;
}) {
  const { t } = useLanguage();
  const tr = t.admin.results;
  const done = sets.some((set) => set.completed || set.reps || set.weight);
  const work = sets.filter((set) => !set.warmup);
  const [head] = work;
  const record = sets.some(isRecord);
  const same = done && !!head?.completed && !!(head.reps || head.weight) && work.every((set) => sameSet(set, head));
  // Said on the right already: only the warm-up is left for the chips
  const chips = !done ? [] : same ? sets.filter((set) => set.warmup) : sets;
  const trophy = <Trophy className="h-3.5 w-3.5 shrink-0 text-primary-ink" role="img" aria-label={t.athlete.session.personalRecord} />;
  const withUnit = (reps: string) => (/^\d+$/.test(reps.trim()) ? `${reps} ${t.athlete.activity.reps}` : reps);

  return (
    <li className={cn("flex items-center gap-3 py-2.5", !done && "text-muted-foreground")}>
      {media ? <ExerciseThumb media={media} className={cn("h-13 w-13", !done && "opacity-45")} /> : null}
      <div className="min-w-0 flex-1">
        <p className="line-clamp-2 text-[15px] font-semibold leading-snug">{name}</p>
        {chips.length > 0 && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            {chips.map((set, i) => (
              <span
                key={i}
                title={set.warmup ? tr.warmup : undefined}
                className={cn(
                  "inline-flex h-7 items-center gap-1 rounded-full bg-foreground/[0.07] px-2.5 text-[13px] font-medium tabular-nums",
                  isRecord(set) && "bg-primary/20",
                  set.warmup && "text-muted-foreground",
                  !set.completed && "text-muted-foreground line-through"
                )}
              >
                {set.warmup && <span className="font-bold text-primary-ink">A<span className="sr-only"> ({tr.warmup})</span></span>}
                {isRecord(set) && trophy}
                {set.weight ? [`${set.weight} kg`, set.reps].filter(Boolean).join(" × ") : set.reps ? withUnit(set.reps) : tr.notLogged}
              </span>
            ))}
          </div>
        )}
      </div>
      {!done ? (
        <span className="shrink-0 text-sm">{tr.skippedExercise}</span>
      ) : same ? (
        <span className="shrink-0 text-right">
          <span className="flex items-center justify-end gap-1.5 font-display text-lg font-bold leading-tight tabular-nums">
            {record && trophy}
            {work.length} × {head.reps || `${head.weight} kg`}
          </span>
          {head.weight && head.reps && <span className="block text-sm text-muted-foreground tabular-nums">{head.weight} kg</span>}
        </span>
      ) : null}
    </li>
  );
}

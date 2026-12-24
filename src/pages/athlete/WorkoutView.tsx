import { workoutExerciseTitle } from "@/data/openReps";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { GlassRow } from "@/components/glass/GlassRow";
import { BackButton } from "@/components/BackButton";
import AthletePortalLayout from "@/components/athlete/AthletePortalLayout";
import FinishWorkoutSheet from "@/components/athlete/FinishWorkoutSheet";
import { WorkoutResult } from "@/components/athlete/WorkoutResult";
import { Button } from "@/components/glass/AppButton";
import { Card } from "@/components/ui/card";
import { ActionMenu } from "@/components/ui/action-menu";
import { ExerciseHowTo } from "@/components/athlete/session/ExerciseHowTo";
import { ExerciseThumb, exerciseMedia } from "@/components/athlete/session/ExerciseMedia";
import { workoutTotals } from "@/components/athlete/workoutTotals";
import { PlanViz } from "@/components/timeline/workout-viz/PlanViz";
import { formatPrescription } from "@/utils/exercisePrescription";
import { useAuth } from "@/contexts/AuthContext";
import { hasPostForAssignment } from "@/services/timelineService";
import { useLanguage, type TranslationsType } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { clearSessionDraft, getDraftProgress, loadSessionDraft } from "@/lib/sessionDraft";
import ShareWorkoutSheet from "@/components/athlete/ShareWorkoutSheet";
import { buildWorkoutSummary } from "@/utils/buildWorkoutSummary";
import { getAllExercises } from "@/services/exercisesService";
import {
  getAssignmentsWithWorkoutsByAthlete,
  resetWorkoutAssignment,
  toggleAssignmentComplete,
  markAssignmentSkipped,
  unmarkAssignmentSkipped,
  deleteAssignment,
} from "@/services/workoutAssignmentsService";
import type { Exercise, WorkoutExercise } from "@/types/exercise";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import type { WorkoutStage, WorkoutType } from "@/types/workout";
import { useAthleteZones } from "@/hooks/useAthleteZones";
import { athleteRange, type AthleteZones } from "@/utils/zones";
import { durationUnitLabel, workoutLabels, type WorkoutLabels } from "@/utils/workoutLabels";
import { Check, CheckCircle2, Ellipsis, Pencil, Play, RotateCcw, Share2, Trash2, XCircle } from "lucide-react";

import { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { formatDate } from "@/lib/dates";
import { DetailSkeleton } from "@/components/feedback/skeletons";
import { sportKey } from "@/components/timeline/sport";
import { stepSeconds } from "@/components/timeline/workout-viz/planModel";

// Utility functions for formatting
const formatDuration = (stage: WorkoutStage, L: WorkoutLabels, lapLabel: string): string => {
  if (stage.duration.type === "lapButton") {
    return lapLabel;
  }
  if (stage.duration.value !== undefined) {
    // Older workouts may store the legacy unit "minutes", so widen to string
    const unit: string = stage.duration.unit || "";
    const value = stage.duration.value;
    if ((unit === "min" || unit === "minutes") && value % 1 !== 0) {
      const totalSeconds = Math.round(value * 60);
      const mins = Math.floor(totalSeconds / 60);
      const secs = totalSeconds % 60;
      return `${mins}:${secs.toString().padStart(2, "0")} ${unit}`;
    }
    return `${value} ${durationUnitLabel(unit)}`;
  }
  return L.duration(stage.duration.type);
};

// Convert decimal pace (e.g. 5.3 → "5:30", 5.45 → "5:45") to MM:SS
const decimalToMMSS = (val: number): string => {
  const mins = Math.floor(val);
  const secs = Math.round((val - mins) * 100);
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const isPaceType = (type: string) => type === "pace" || type === "targetPace" || type === "cssBasedPace";

const formatIntensity = (stage: WorkoutStage, L: WorkoutLabels, t: TranslationsType): string | null => {
  if (stage.intensity.type === "none") {
    return null;
  }
  if (isPaceType(stage.intensity.type)) {
    const unit = stage.intensity.unit || "min/km";
    if (stage.intensity.min !== undefined && stage.intensity.max !== undefined) {
      return `${decimalToMMSS(stage.intensity.min)}-${decimalToMMSS(stage.intensity.max)} ${unit}`;
    }
    if (stage.intensity.value !== undefined) {
      return `${decimalToMMSS(stage.intensity.value)} ${unit}`;
    }
  }
  if (stage.intensity.type === "heartRateZone" && stage.intensity.value !== undefined) {
    return `${t.workoutMeta.hrZone} ${stage.intensity.value}`;
  }
  if (stage.intensity.type === "powerZone" && stage.intensity.value !== undefined) {
    return `${t.workoutMeta.powerZoneShort} ${stage.intensity.value}`;
  }
  if (stage.intensity.min !== undefined && stage.intensity.max !== undefined) {
    return `${stage.intensity.min}-${stage.intensity.max} ${stage.intensity.unit || ""}`;
  }
  if (stage.intensity.value !== undefined) {
    return `${stage.intensity.value} ${stage.intensity.unit || ""}`;
  }
  return L.intensity(stage.intensity.type);
};

const formatSwimmingDetails = (stage: WorkoutStage, L: WorkoutLabels): string[] => {
  const details: string[] = [];
  if (stage.strokeType) {
    details.push(L.stroke(stage.strokeType));
  }
  if (stage.drillType && stage.drillType !== "none") {
    details.push(L.drill(stage.drillType));
  }
  if (stage.equipment && stage.equipment !== "none") {
    details.push(L.swimEquipment(stage.equipment));
  }
  return details;
};

/** Duration of a step for the timeline: "15 min", "400 m", "1:30" ... */
const stepSecondsLabel = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  if (m >= 60) return `${Math.floor(m / 60)}h${m % 60 ? ` ${String(m % 60).padStart(2, "0")}` : ""}`;
  return s ? `${m}:${String(s).padStart(2, "0")}` : `${m} min`;
};

/** Target as a chip: "Z2 114–133 bpm" (`range`: that zone for this athlete), "Pace 5:00–5:30 /km", ... (pace always in mm:ss) */
const intensityChip = (stage: WorkoutStage, L: WorkoutLabels, t: TranslationsType, range?: string): { kind: string; value: string } | null => {
  const i = stage.intensity;
  if (!i || i.type === "none") return null;
  if ((i.type === "heartRateZone" || i.type === "powerZone") && i.value !== undefined) return { kind: `Z${i.value}`, value: range ?? "" };
  if (i.type === "paceZone" && i.value !== undefined) return { kind: `Z${i.value}`, value: range ?? t.athlete.workoutView.paceChip };
  const text = formatIntensity(stage, L, t);
  if (!text) return null;
  return { kind: isPaceType(i.type) ? t.athlete.workoutView.paceChip : L.intensity(i.type), value: text };
};

/**
 * One step of the timeline: dot in the sport colour (lighter for easy steps),
 * name, duration on the right, the target as a chip and the coach's note — all
 * visible, nothing to expand (docs/design/workout-screens §2.1).
 */
const StepRow = ({ stage, sport, workoutType, zones, t, nested = false }: { stage: WorkoutStage; sport: string; workoutType: WorkoutType; zones: AthleteZones | null; t: TranslationsType; nested?: boolean }) => {
  const L = workoutLabels(t);
  const easy = stage.type === "warmup" || stage.type === "cooldown" || stage.type === "recovery" || stage.type === "rest";
  const chip = intensityChip(stage, L, t, athleteRange(stage.intensity, workoutType, zones));
  const swim = formatSwimmingDetails(stage, L);
  return (
    <li className={cn("relative flex gap-3", nested ? "py-1.5" : "py-2")}>
      <span
        aria-hidden
        className="relative z-10 mt-1.5 h-3 w-3 shrink-0 rounded-full ring-4 ring-background"
        style={{ backgroundColor: `color-mix(in srgb, hsl(var(--sport-${sport})) ${easy ? 40 : 100}%, hsl(var(--background)))` }}
      />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline justify-between gap-3">
          <p className="truncate text-sm font-semibold">{L.stage(stage.type)}</p>
          <p className="shrink-0 text-sm font-semibold tabular-nums">{formatDuration(stage, L, t.athlete.workoutView.pressLapButton)}</p>
        </div>
        {(chip || swim.length > 0) && (
          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            {chip && (
              <span className="inline-flex items-center gap-1 rounded-md border border-foreground/10 bg-foreground/5 px-1.5 py-0.5">
                <b className="font-semibold text-foreground">{chip.kind}</b>
                {chip.value && <span className="tabular-nums">{chip.value}</span>}
              </span>
            )}
            {swim.map((d) => <span key={d}>{d}</span>)}
          </div>
        )}
        {stage.notes && <p className="mt-1 text-xs text-muted-foreground whitespace-pre-wrap">{stage.notes}</p>}
      </div>
    </li>
  );
};

/** All steps open, in order, with repeats as a dashed block */
const StageTimeline = ({ stages, sport, workoutType, zones, t }: { stages: WorkoutStage[]; sport: string; workoutType: WorkoutType; zones: AthleteZones | null; t: TranslationsType }) => (
  <ol className="relative space-y-1 before:absolute before:bottom-3 before:left-[5px] before:top-3 before:w-px before:bg-border">
    {stages.map((stage) =>
      stage.type === "repeat" ? (
        <li key={stage.id} className="relative ml-6 rounded-2xl border border-dashed border-foreground/20 px-3 py-2">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-bold">{t.athlete.workoutView.repeatBlock.replace("{{n}}", String(stage.repeatCount || 2))}</p>
            {(() => {
              const inner = (stage.stages ?? []).map((s) => (s.duration?.type === "time" ? stepSeconds(s, workoutType) : undefined));
              if (!inner.length || inner.some((x) => x === undefined)) return null;
              const total = (inner as number[]).reduce((a, b) => a + b, 0) * (stage.repeatCount || 2);
              return <p className="shrink-0 text-sm font-semibold tabular-nums text-muted-foreground">{stepSecondsLabel(total)}</p>;
            })()}
          </div>
          <ol className="ml-[-2px]">
            {(stage.stages ?? []).map((nested) => (
              <StepRow key={nested.id} stage={nested} sport={sport} workoutType={workoutType} zones={zones} t={t} nested />
            ))}
          </ol>
        </li>
      ) : (
        <StepRow key={stage.id} stage={stage} sport={sport} workoutType={workoutType} zones={zones} t={t} />
      )
    )}
  </ol>
);

/** One exercise: its picture, name and target. Tap for the movement and how to do it. */
const ExerciseItem = ({ item, exercise }: { item: WorkoutExercise; exercise?: Exercise }) => {
  const { t, language } = useLanguage();
  const [open, setOpen] = useState(false);
  const target = formatPrescription(item, t);
  return (
    <>
      <GlassRow onClick={() => setOpen(true)} className="rounded-3xl">
        <ExerciseThumb media={exerciseMedia(item, exercise)} className="h-14 w-14" />
        <span className="min-w-0 flex-1">
          <span className="line-clamp-2 text-base font-semibold leading-snug">{workoutExerciseTitle(item, exercise, language) || t.athlete.session.exerciseFallback}</span>
          <span className="block truncate text-sm font-normal tabular-nums text-muted-foreground">{target}</span>
        </span>
      </GlassRow>
      <ExerciseHowTo open={open} onOpenChange={setOpen} item={item} exercise={exercise} target={target} />
    </>
  );
};

/** What the page remembers of how it was opened: from another page, "back" returns there */
type WorkoutLinkState = { back?: boolean } | null;

/** One workout: the plan until it is done, then what was done. */
const AthleteWorkoutView = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const tw = t.athlete.workoutView;
  const { toast } = useToast();
  const [allAssignments, setAllAssignments] = useState<AssignmentWithWorkout[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [alreadyPosted, setAlreadyPosted] = useState(false);
  const [confirm, setConfirm] = useState<"done" | "notDone" | "remove" | null>(null);
  const [showFinish, setShowFinish] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const { zones } = useAthleteZones(user?.uid);

  const assignment = allAssignments.find((a) => a.id === id);
  // Kept while nothing changed: the share window draws its image again for a new one
  const summary = useMemo(() => (assignment ? buildWorkoutSummary(assignment, allAssignments) : undefined), [assignment, allAssignments]);
  const update = (change: Partial<AssignmentWithWorkout>) =>
    setAllAssignments((all) => all.map((a) => (a.id === id ? { ...a, ...change } : a)));

  useEffect(() => {
    if (!user || !id) return;
    const load = async () => {
      try {
        const assignments = await getAssignmentsWithWorkoutsByAthlete(user.uid);
        setAllAssignments(assignments);
        const found = assignments.find((a) => a.id === id);
        if (found?.completedAt) {
          hasPostForAssignment(user.uid, found.id).then(setAlreadyPosted).catch(() => {});
        }
        if (found?.workout.type === "strength") {
          // Without them the workout still shows
          await getAllExercises().then(setExercises).catch((error) => console.error("Error loading exercises:", error));
        }
      } catch (error) {
        console.error("Error loading workout:", error);
        toast({ title: t.common.error, description: t.athlete.toast.workoutLoadError, variant: "destructive" });
      } finally {
        setLoading(false);
      }
    };
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, id, toast]);

  // By name for old workouts
  const getExerciseByIdOrName = (item: WorkoutExercise): Exercise | undefined =>
    exercises.find((e) => e.id === item.exerciseId) ?? exercises.find((e) => !!item.exerciseName && e.name === item.exerciseName);

  if (loading) {
    return (
      <div className="min-h-dvh bg-background">
        <DetailSkeleton className="mx-auto max-w-2xl p-4 pt-[max(1rem,env(safe-area-inset-top))]" />
      </div>
    );
  }

  if (!assignment) {
    return (
      <div className="min-h-dvh bg-background flex flex-col items-center justify-center p-4">
        <p className="text-muted-foreground mb-4">{tw.workoutNotFound}</p>
        <Button onClick={() => navigate("/athlete")}>{tw.goBack}</Button>
      </div>
    );
  }

  const workout = assignment.workout;
  const isCompleted = !!assignment.completedAt;
  const isStrength = workout.type === "strength";
  // Finished sets live in the session; a workout marked as done without any has nothing to show there either
  const openSession = () => navigate(`/athlete/workout/${id}/session`);
  const goBack = () => {
    if ((location.state as WorkoutLinkState)?.back) navigate(-1);
    else navigate("/athlete/calendar");
  };

  // An unfinished session on this phone (same rule the session uses to restore it)
  const draft = isStrength ? loadSessionDraft(assignment.id) : null;
  const draftProgress =
    draft && (!assignment.completedAt || draft.updatedAt > assignment.completedAt.getTime()) ? getDraftProgress(draft) : null;
  const totals = workoutTotals(workout, t, language === "pt" ? "pt-BR" : "en");
  const date = assignment.completedAt ?? assignment.scheduledDate;

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    try {
      await action();
      setConfirm(null);
    } catch (error) {
      console.error("Error updating workout:", error);
      toast({ title: t.common.error, description: t.athlete.toast.workoutStatusError, variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const markDone = () =>
    run(async () => {
      await toggleAssignmentComplete(assignment.id, true);
      update({ completedAt: new Date(), skipped: false });
      toast({ title: t.athlete.toast.workoutCompleted });
    });

  const markNotDone = () =>
    run(async () => {
      await resetWorkoutAssignment(assignment.id);
      clearSessionDraft(assignment.id);
      update({
        completedAt: null,
        progressData: undefined,
        activityData: undefined,
        completionPercentage: undefined,
        totalTime: undefined,
        rpe: undefined,
        athleteNotes: undefined,
      });
    });

  const setSkipped = (skipped: boolean) =>
    run(async () => {
      await (skipped ? markAssignmentSkipped(assignment.id) : unmarkAssignmentSkipped(assignment.id));
      update({ skipped });
      toast({ title: skipped ? t.athlete.workouts.markedNotDone : t.athlete.workouts.reopened });
    });

  const remove = () =>
    run(async () => {
      await deleteAssignment(assignment.id);
      clearSessionDraft(assignment.id);
      toast({ title: t.athlete.workouts.extraRemoved });
      goBack();
    });

  const actions = [
    { icon: Pencil, label: tw.editResult, onClick: isStrength ? openSession : () => setShowFinish(true), hidden: !isCompleted },
    // Done without logging sets; it asks first
    { icon: CheckCircle2, label: tw.markAsDone, onClick: () => setConfirm("done"), hidden: !isStrength || isCompleted },
    { icon: XCircle, label: tw.didNotDo, onClick: () => setSkipped(true), hidden: isCompleted || assignment.skipped || assignment.selfLogged },
    { icon: RotateCcw, label: tw.reopen, onClick: () => setSkipped(false), hidden: isCompleted || !assignment.skipped },
    { icon: RotateCcw, label: tw.markNotDone, onClick: () => setConfirm("notDone"), hidden: !isCompleted || assignment.selfLogged },
    // Only what the athlete added; the coach's workouts are the coach's to remove
    { icon: Trash2, label: t.athlete.workouts.removeExtra, onClick: () => setConfirm("remove"), destructive: true, hidden: !assignment.selfLogged },
  ].filter((a) => !a.hidden);

  const plan = isStrength ? (
    <div className="space-y-2.5">
      {workout.exercises?.map((item) => <ExerciseItem key={item.id} item={item} exercise={getExerciseByIdOrName(item)} />)}
    </div>
  ) : (
    <StageTimeline stages={workout.stages} sport={sportKey(workout.type)} workoutType={workout.type} zones={zones} t={t} />
  );
  // The sets done already name every exercise; without them (marked as done) the plan still says what it was
  const showPlan = !isCompleted || !isStrength || !assignment.progressData?.length;
  const bigButton = "!h-14 w-full rounded-full !text-lg font-bold";

  return (
    <AthletePortalLayout showHeader={false} hideBottomNav>
      {/* Own header (back, what and when, the rest behind "⋯"), so there's one bar, not two */}
      <header className="sticky top-0 z-40 bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-lg items-center gap-3 px-4 lg:max-w-5xl">
          <BackButton className="!h-10 w-10" onClick={goBack} label={tw.goBack} />
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-sm font-semibold">{t.workoutMeta.types[workout.type] ?? workout.type}</p>
            <p className="text-xs text-muted-foreground first-letter:uppercase">{[formatDate(date, "weekdayShort", language), assignment.selfLogged ? t.athlete.activity.extra : null].filter(Boolean).join(" · ")}</p>
          </div>
          <ActionMenu title={workout.name} items={actions}>
            <Button type="button" variant="outline" size="icon" aria-label={t.common.actions} disabled={busy}>
              <Ellipsis />
            </Button>
          </ActionMenu>
        </div>
      </header>

      <div className="mx-auto w-full max-w-lg px-4 pt-3 pb-32 lg:grid lg:max-w-5xl lg:grid-cols-2 lg:items-start lg:gap-10 lg:pb-10">
        <div className="space-y-5 lg:sticky lg:top-20">
          <h1 className="pt-2 text-center text-2xl font-bold leading-tight text-balance wrap-break-word">{workout.name}</h1>
          {!isCompleted && (
            <>
              {assignment.skipped && <p className="!mt-1 text-center text-sm font-semibold text-destructive-ink">{t.athlete.workouts.notDone}</p>}
              {totals.length > 0 && (
                <dl className="flex">
                  {totals.map((x) => (
                    <div key={x.label} className="flex min-w-0 flex-1 flex-col-reverse text-center">
                      <dt className="text-sm text-muted-foreground">{x.label}</dt>
                      <dd className="whitespace-nowrap font-display text-2xl font-extrabold tabular-nums">{x.value}</dd>
                    </div>
                  ))}
                </dl>
              )}
              {!isStrength && (
                <PlanViz workout={workout} label={tw.stagesChart.replace("{{n}}", String(workout.stages?.length ?? 0))} />
              )}
            </>
          )}
          {isCompleted && <WorkoutResult assignment={assignment} history={allAssignments} />}

          {workout.notes?.trim() && (
            <Card className="px-5 py-4">
              <p className="text-sm font-semibold text-primary-ink">{tw.fromCoach}</p>
              <p className="mt-0.5 whitespace-pre-wrap">{workout.notes}</p>
            </Card>
          )}

          {/* The one thing to do: always in reach on a phone, under the numbers on a computer */}
          <div className="fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-background from-60% to-transparent px-4 pt-8 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:bg-none lg:p-0">
            <div className="mx-auto max-w-lg">
              {isCompleted && !draftProgress ? (
                <Button type="button" className={bigButton} onClick={() => setShowShare(true)}>
                  <Share2 />
                  {t.athlete.share.button}
                </Button>
              ) : isStrength ? (
                <Button type="button" className={bigButton} onClick={openSession}>
                  <Play className="fill-current" />
                  {draftProgress ? tw.resumeWorkout : tw.startWorkout}
                  {draftProgress && <span className="text-base font-semibold tabular-nums opacity-75">{draftProgress.percent}%</span>}
                </Button>
              ) : (
                <Button type="button" className={bigButton} onClick={() => setShowFinish(true)}>
                  <Check strokeWidth={3} />
                  {tw.completeWorkout}
                </Button>
              )}
            </div>
          </div>
        </div>

        {showPlan && (
          <div className="mt-6 lg:mt-0">
            {isCompleted && <h2 className="mb-2 px-1 text-base font-bold">{tw.plannedTitle}</h2>}
            {plan}
          </div>
        )}
      </div>

      {!isStrength && <FinishWorkoutSheet open={showFinish} onOpenChange={setShowFinish} assignment={assignment} onSaved={update} />}
      {isCompleted && summary && (
        <ShareWorkoutSheet
          open={showShare}
          onOpenChange={setShowShare}
          summary={summary}
          assignmentId={assignment.id}
          alreadyPosted={alreadyPosted}
          onPosted={() => setAlreadyPosted(true)}
        />
      )}

      <ResponsiveConfirm
        open={confirm === "done"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={tw.markDoneTitle}
        description={tw.markDoneDescription}
        confirmLabel={tw.markDoneConfirm}
        loading={busy}
        onConfirm={markDone}
      />
      <ResponsiveConfirm
        open={confirm === "notDone"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={tw.markNotDoneTitle}
        description={tw.markNotDoneDescription}
        confirmLabel={tw.markNotDone}
        destructive
        loading={busy}
        onConfirm={markNotDone}
      />
      <ResponsiveConfirm
        open={confirm === "remove"}
        onOpenChange={(open) => !open && setConfirm(null)}
        title={t.athlete.workouts.removeExtra}
        description={t.athlete.workouts.removeExtraDescription.replace("{{name}}", workout.name)}
        confirmLabel={t.common.remove}
        destructive
        loading={busy}
        onConfirm={remove}
      />
    </AthletePortalLayout>
  );
};

export default AthleteWorkoutView;

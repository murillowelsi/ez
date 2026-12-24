import { workoutExerciseTitle } from "@/data/openReps";
import { ModalActions } from "@/components/ui/modal-actions";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { GlassRow } from "@/components/glass/GlassRow";
import { BackButton } from "@/components/BackButton";
import AthletePortalLayout from "@/components/athlete/AthletePortalLayout";
import WorkoutChecklistDrawer from "@/components/athlete/WorkoutChecklistDrawer";
import { Button } from "@/components/glass/AppButton";
import { Card } from "@/components/ui/card";
import { ActionMenu } from "@/components/ui/action-menu";
import { ExerciseHowTo } from "@/components/athlete/session/ExerciseHowTo";
import { ExerciseThumb, exerciseMedia } from "@/components/athlete/session/ExerciseMedia";
import { workoutTotals } from "@/components/athlete/workoutTotals";
import { PlanViz } from "@/components/timeline/workout-viz/PlanViz";
import { formatPrescription } from "@/utils/exercisePrescription";
import { ToastAction } from "@/components/ui/toast";
import { useAuth } from "@/contexts/AuthContext";
import { CreatePostModal } from "@/components/timeline/CreatePostModal";
import { createMentionNotifications, createTimelinePost, hasPostForAssignment } from "@/services/timelineService";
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
  completeEnduranceWorkout,
} from "@/services/workoutAssignmentsService";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { ActivityData } from "@/types/workoutAssignment";
import type { Exercise, WorkoutExercise } from "@/types/exercise";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import type { WorkoutStage, WorkoutType } from "@/types/workout";
import { useAthleteZones } from "@/hooks/useAthleteZones";
import { athleteRange, type AthleteZones } from "@/utils/zones";
import { durationUnitLabel, workoutLabels, type WorkoutLabels } from "@/utils/workoutLabels";
import { pacePer100m, pacePerKm, swimDistanceMeters } from "@/utils/activityFormat";
import { formatDuration as formatElapsed, nextDurationInput, normalizeDurationInput, parseDuration, type DurationInputMode } from "@/utils/durationInput";
import {
  Check,
  CheckCircle2,
  Circle,
  ClipboardList,
  Loader2,
  MoreHorizontal,
  Play,
  RotateCcw,
  Share2,
} from "lucide-react";

import { useEffect, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { formatDate } from "@/lib/dates";
import { DetailSkeleton } from "@/components/feedback/skeletons";
import { WorkoutSummaryCard } from "@/components/timeline/WorkoutSummaryCard";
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

const AthleteWorkoutView = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, displayName, photoURL, userRole } = useAuth();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [assignment, setAssignment] = useState<AssignmentWithWorkout | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [completing, setCompleting] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareCaption, setShareCaption] = useState("");
  const [shareWorkoutSummary, setShareWorkoutSummary] = useState<import("@/types/timeline").WorkoutSummary | undefined>();
  const [showShareSheet, setShowShareSheet] = useState(false);
  const [alreadyPosted, setAlreadyPosted] = useState(false);
  // All of the athlete's assignments — PRs of a past session are measured against earlier ones
  const [allAssignments, setAllAssignments] = useState<AssignmentWithWorkout[]>([]);
  const [showActivityDrawer, setShowActivityDrawer] = useState(false);
  const [showChecklistDrawer, setShowChecklistDrawer] = useState(false);
  const [showIncompleteDrawer, setShowIncompleteDrawer] = useState(false);
  const [showMarkDoneConfirm, setShowMarkDoneConfirm] = useState(false);
  // stageInputs mirrors workout.stages:
  //   regular stage → { type: "regular", pace: "MM:SS" }
  //   repeat stage  → { type: "repeat", reps: string[][] } (reps[repIdx][nestedStageIdx] = pace "MM:SS")
  const [activityForm, setActivityForm] = useState<{
    elapsedTime: string;
    distance: string;
    avgHeartRate: string;
    avgPace: string;
    avgSpeed: string;
    avgPower: string;
    paceManuallyEdited: boolean;
    stageInputs: Array<
      | { type: "regular"; pace: string }
      | { type: "repeat"; reps: string[][] }
    >;
  }>({
    elapsedTime: "",
    distance: "",
    avgHeartRate: "",
    avgPace: "",
    avgSpeed: "",
    avgPower: "",
    paceManuallyEdited: false,
    stageInputs: [],
  });
  const { zones } = useAthleteZones(user?.uid);
  // How the elapsed-time field groups digits (see nextDurationInput)
  const elapsedMode = useRef<DurationInputMode>("auto");

  useEffect(() => {
    const loadAssignment = async () => {
      if (!user || !id) return;

      try {
        const assignments = await getAssignmentsWithWorkoutsByAthlete(user.uid);
        const found = assignments.find((a) => a.id === id);
        if (found) {
          setAssignment(found);
          setAllAssignments(assignments);
          if (found.completedAt) {
            hasPostForAssignment(user.uid, found.id)
              .then(setAlreadyPosted)
              .catch(() => {});
          }
          // Load exercises if it's a strength workout
          if (found.workout.type === "strength") {
            try {
              const allExercises = await getAllExercises();
              setExercises(allExercises);
            } catch (exerciseError) {
              console.error("Error loading exercises:", exerciseError);
              // Continue without exercises - workout will still display
            }
          }
        }
      } catch (error) {
        console.error("Error loading workout:", error);
        toast({
          title: t.common.error,
          description: t.athlete.toast.workoutLoadError,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    if (user && id) {
      loadAssignment();
    }
  }, [user, id, toast]);

  // Helper to find exercise by ID or name (fallback for old workouts)
  const getExerciseByIdOrName = (workoutExercise: WorkoutExercise): Exercise | undefined => {
    // Try by ID first
    let exercise = exercises.find((e) => e.id === workoutExercise.exerciseId);
    // If not found, try by name
    if (!exercise && workoutExercise.exerciseName) {
      exercise = exercises.find((e) => e.name === workoutExercise.exerciseName);
    }
    return exercise;
  };

  const isEnduranceWorkout = (type: string) =>
    type === "running" || type === "cycling" || type === "swimming";

  // Parse "MM:SS" string to seconds
  const parsePaceInput = (val: string): number | undefined => {
    const parts = val.trim().split(":").map(Number);
    if (parts.length !== 2 || parts.some(isNaN)) return undefined;
    return parts[0] * 60 + parts[1];
  };

  // Format seconds to "MM:SS"
  const formatPace = (secs: number) => {
    const m = Math.floor(secs / 60);
    const s = Math.round(secs % 60);
    return `${m}:${s.toString().padStart(2, "0")}`;
  };

  // "h:mm:ss" or "m:ss" to seconds; 0 when empty or invalid (see utils/durationInput)
  const parseElapsedTime = (val: string): number => parseDuration(val) ?? 0;
  const elapsedInvalid = !!activityForm.elapsedTime.trim() && parseDuration(activityForm.elapsedTime) === undefined;

  // Derive pace from elapsed time string and distance
  const derivePace = (elapsedTime: string, distance: string, type: string): string => {
    const totalSecs = parseElapsedTime(elapsedTime);
    const dist = parseFloat(distance);
    // Swim distance is typed in metres, run distance in km
    const pace = type === "swimming" ? pacePer100m(totalSecs, dist) : pacePerKm(totalSecs, dist);
    return pace ? formatPace(pace) : "";
  };

  // Derive avg speed (km/h) from elapsed time and distance (km)
  const deriveSpeed = (elapsedTime: string, distance: string): string => {
    const totalSecs = parseElapsedTime(elapsedTime);
    const dist = parseFloat(distance);
    if (!totalSecs || !dist || dist <= 0) return "";
    return ((dist / totalSecs) * 3600).toFixed(1);
  };

  // Convert a decimal pace (e.g. 5.3 → "05:30") to "MM:SS" string
  const decimalPaceToMMSS = (dec: number): string => {
    const m = Math.floor(dec);
    const s = Math.round((dec - m) * 100);
    return `${m.toString().padStart(2, "0")}:${s.toString().padStart(2, "0")}`;
  };

  // Pre-fill pace "MM:SS" from a stage's coach-defined intensity.
  // Uses min pace (fastest / lowest number) when a range is set.
  const stageToPaceString = (stage: import("@/types/workout").WorkoutStage): string => {
    if (!isPaceType(stage.intensity.type)) return "";
    const paceDec = stage.intensity.min ?? stage.intensity.value;
    if (!paceDec) return "";
    return decimalPaceToMMSS(paceDec);
  };


  const handleToggleComplete = async () => {
    if (!assignment) return;

    const newCompletedState = !assignment.completedAt;

    // When un-completing an endurance workout, show options drawer
    if (!newCompletedState && isEnduranceWorkout(assignment.workout.type)) {
      setShowIncompleteDrawer(true);
      return;
    }

    // When completing an endurance workout, show the data drawer
    if (newCompletedState && isEnduranceWorkout(assignment.workout.type)) {
      const stageInputs = assignment.workout.stages.map((s) => {
        if (s.type === "repeat") {
          return {
            type: "repeat" as const,
            reps: Array.from({ length: s.repeatCount || 1 }, () =>
              (s.stages ?? []).map((nested) => stageToPaceString(nested))
            ),
          };
        }
        return { type: "regular" as const, pace: stageToPaceString(s) };
      });
      elapsedMode.current = "auto";
      setActivityForm({ elapsedTime: "", distance: "", avgHeartRate: "", avgPace: "", avgSpeed: "", avgPower: "", paceManuallyEdited: false, stageInputs });
      setShowActivityDrawer(true);
      return;
    }

    // One tap would close the whole workout without any sets logged, so confirm first
    if (newCompletedState) {
      setShowMarkDoneConfirm(true);
      return;
    }

    await applyToggleComplete(false);
  };

  const undoMarkDone = async (assignmentId: string) => {
    try {
      await toggleAssignmentComplete(assignmentId, false);
      setAssignment((prev) => (prev ? { ...prev, completedAt: null } : prev));
      setShowShareSheet(false);
    } catch (error) {
      console.error("Error updating workout:", error);
      toast({ title: t.common.error, description: t.athlete.toast.workoutStatusError, variant: "destructive" });
    }
  };

  const applyToggleComplete = async (newCompletedState: boolean) => {
    if (!assignment) return;
    setShowMarkDoneConfirm(false);
    setCompleting(true);
    try {
      await toggleAssignmentComplete(assignment.id, newCompletedState);

      setAssignment({
        ...assignment,
        completedAt: newCompletedState ? new Date() : null,
      });

      toast({
        title: newCompletedState ? t.athlete.toast.workoutCompleted : t.athlete.toast.workoutUnmarked,
        description: newCompletedState
          ? t.athlete.workoutView.workoutCompletedDesc
          : t.athlete.workoutView.workoutUnmarkedDesc,
        ...(newCompletedState
          ? {
              // Longer than the default 3 s so there's time to hit Undo
              duration: 6000,
              action: (
                <ToastAction altText={t.athlete.workoutView.undo} onClick={() => undoMarkDone(assignment.id)}>
                  {t.athlete.workoutView.undo}
                </ToastAction>
              ),
            }
          : {}),
      });
      if (newCompletedState && assignment) {
        setShareCaption(t.athlete.workoutView.shareCaption.replace("{{name}}", assignment.workout.name));
        setShareWorkoutSummary({
          workoutName: assignment.workout.name,
          workoutType: assignment.workout.type,
          completionPercentage: assignment.completionPercentage,
        });
        setShowShareSheet(true);
      }
    } catch (error) {
      console.error("Error updating workout:", error);
      toast({
        title: t.common.error,
        description: t.athlete.toast.workoutStatusError,
        variant: "destructive",
      });
    } finally {
      setCompleting(false);
    }
  };


  const handleEditActivityData = () => {
    if (!assignment) return;
    setShowIncompleteDrawer(false);
    const existing = assignment.activityData ?? {};
    const stageInputs = assignment.workout.stages.map((s) => {
      if (s.type === "repeat") {
        return {
          type: "repeat" as const,
          reps: Array.from({ length: s.repeatCount || 1 }, () =>
            (s.stages ?? []).map((nested) => stageToPaceString(nested))
          ),
        };
      }
      return { type: "regular" as const, pace: stageToPaceString(s) };
    });
    elapsedMode.current = "auto";
    setActivityForm({
      elapsedTime: existing.elapsedTime ? formatElapsed(existing.elapsedTime) : "",
      distance:
        existing.distance === undefined
          ? ""
          : assignment.workout.type === "swimming"
          ? String(swimDistanceMeters(existing.distance) ?? "")
          : String(existing.distance),
      avgHeartRate: existing.avgHeartRate !== undefined ? String(existing.avgHeartRate) : "",
      avgPace: existing.avgPace !== undefined ? formatPace(existing.avgPace) : "",
      avgSpeed: existing.avgSpeed !== undefined ? String(existing.avgSpeed) : "",
      avgPower: existing.avgPower !== undefined ? String(existing.avgPower) : "",
      paceManuallyEdited: !!existing.avgPace,
      stageInputs,
    });
    setShowActivityDrawer(true);
  };

  const handleMarkIncomplete = async () => {
    if (!assignment) return;
    setShowIncompleteDrawer(false);
    setCompleting(true);
    try {
      await toggleAssignmentComplete(assignment.id, false);
      setAssignment({ ...assignment, completedAt: null, activityData: undefined });
      toast({
        title: t.athlete.toast.workoutUnmarked,
        description: t.athlete.workoutView.workoutUnmarkedDesc,
      });
    } catch (error) {
      console.error("Error updating workout:", error);
      toast({ title: t.common.error, description: t.athlete.toast.workoutStatusError, variant: "destructive" });
    } finally {
      setCompleting(false);
    }
  };

  const handleSaveActivityData = async (skip = false) => {
    if (!assignment) return;
    // Keep the drawer open so the person can fix the time (the field shows why)
    if (!skip && elapsedInvalid) {
      document.getElementById("elapsed-time")?.focus();
      return;
    }
    setCompleting(true);
    setShowActivityDrawer(false);
    try {
      const activityData: ActivityData = {};
      if (!skip) {
        const elapsed = parseElapsedTime(activityForm.elapsedTime);
        if (elapsed > 0) activityData.elapsedTime = elapsed;
        const dist = parseFloat(activityForm.distance);
        if (!isNaN(dist) && dist > 0) activityData.distance = dist;
        const hr = parseInt(activityForm.avgHeartRate);
        if (!isNaN(hr) && hr > 0) activityData.avgHeartRate = hr;
        if (assignment.workout.type === "cycling") {
          const speed = parseFloat(activityForm.avgSpeed);
          if (!isNaN(speed) && speed > 0) activityData.avgSpeed = speed;
          const power = parseFloat(activityForm.avgPower);
          if (!isNaN(power) && power > 0) activityData.avgPower = power;
        } else {
          const pace = parsePaceInput(activityForm.avgPace);
          if (pace !== undefined) activityData.avgPace = pace;
        }
        // Collect stage times
        const stageTimes: import("@/types/workoutAssignment").StageTimeData[] = [];
        activityForm.stageInputs.forEach((input, idx) => {
          if (input.type === "regular") {
            const secs = parsePaceInput(input.pace);
            if (secs !== undefined) stageTimes.push({ stageIndex: idx, time: secs });
          } else {
            const reps = input.reps.map((stageVals) => ({
              times: stageVals.map((v) => { const s = parsePaceInput(v); return s !== undefined ? s : null; }),
            }));
            const hasAny = reps.some((r) => r.times.some((t) => t !== null));
            if (hasAny) stageTimes.push({ stageIndex: idx, reps });
          }
        });
        if (stageTimes.length > 0) activityData.stageTimes = stageTimes;
      }
      await completeEnduranceWorkout(assignment.id, activityData);
      setAssignment({ ...assignment, completedAt: new Date(), activityData });
      toast({
        title: t.athlete.toast.workoutCompleted,
        description: t.athlete.workoutView.workoutCompletedDesc,
      });
      setShareCaption(t.athlete.workoutView.shareCaption.replace("{{name}}", assignment.workout.name));
      setShareWorkoutSummary({
        workoutName: assignment.workout.name,
        workoutType: assignment.workout.type,
        ...activityData,
        stageTimes: activityData.stageTimes?.map((st) => {
          const workoutStage = assignment.workout.stages[st.stageIndex];
          if (st.reps !== undefined) {
            return {
              label: `${workoutStage?.repeatCount ?? ""}x`,
              type: "repeat" as const,
              nestedLabels: (workoutStage?.stages ?? []).map((ns) => workoutLabels(t).stage(ns.type)),
              reps: st.reps,
            };
          }
          return {
            label: workoutLabels(t).stage(workoutStage?.type ?? "run"),
            type: "regular" as const,
            time: st.time,
          };
        }),
      });
      setShowShareSheet(true);
    } catch (error) {
      console.error("Error completing workout:", error);
      toast({
        title: t.common.error,
        description: t.athlete.toast.workoutStatusError,
        variant: "destructive",
      });
    } finally {
      setCompleting(false);
    }
  };

  const handleReset = async () => {
    if (!assignment) return;

    setResetting(true);
    try {
      await resetWorkoutAssignment(assignment.id);
      clearSessionDraft(assignment.id);
      setAssignment({
        ...assignment,
        completedAt: null,
        progressData: undefined,
        completionPercentage: undefined,
        totalTime: undefined,
      });
      setShowResetConfirm(false);
    } catch (error) {
      console.error("Error resetting workout:", error);
      toast({
        title: t.common.error,
        description: t.athlete.toast.workoutStatusError,
        variant: "destructive",
      });
    } finally {
      setResetting(false);
    }
  };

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
        <p className="text-muted-foreground mb-4">{t.athlete.workoutView.workoutNotFound}</p>
        <Button onClick={() => navigate("/athlete")}>{t.athlete.workoutView.goBack}</Button>
      </div>
    );
  }

  const workout = assignment.workout;
  const isCompleted = !!assignment.completedAt;

  // An unfinished session on this phone (same rule the session uses to restore it)
  const draft = workout.type === "strength" ? loadSessionDraft(assignment.id) : null;
  const draftProgress =
    draft && (!assignment.completedAt || draft.updatedAt > assignment.completedAt.getTime())
      ? getDraftProgress(draft)
      : null;
  const isStrength = workout.type === "strength";
  const totals = workoutTotals(workout, t, language === "pt" ? "pt-BR" : "en");
  const date = assignment.completedAt ?? assignment.scheduledDate;
  // Two buttons side by side once done, so smaller letters
  const bigButton = cn("!h-14 min-w-0 flex-1 rounded-full font-bold", isCompleted ? "!text-base" : "!text-lg");

  // Share any completed workout, any time (feed post or image)
  const handleOpenShare = () => {
    if (!assignment) return;
    setShareWorkoutSummary(buildWorkoutSummary(assignment, allAssignments));
    setShareCaption(t.athlete.workoutView.shareCaption.replace("{{name}}", assignment.workout.name));
    setShowShareSheet(true);
  };

  const handleSharePost = async ({ caption, imageUrls, mentions }: import("@/types/timeline").ComposerResult) => {
    if (!user) return;
    const authorName = displayName || user.email || "Athlete";
    const mentionedUserIds = mentions.map((m) => m.id);
    const postId = await createTimelinePost(
      { caption, imageUrls, mentions, workoutSummary: shareWorkoutSummary, assignmentId: assignment?.id },
      user.uid,
      authorName,
      userRole ?? "athlete",
      photoURL
    );
    if (mentionedUserIds?.length) {
      await createMentionNotifications(postId, mentionedUserIds, authorName, caption);
    }
    setShowShareModal(false);
    setAlreadyPosted(true);
    navigate("/athlete/timeline");
  };

  return (
    <>
    <CreatePostModal
      open={showShareModal}
      onOpenChange={setShowShareModal}
      onSubmit={handleSharePost}
      initialCaption={shareCaption}
      workoutSummary={shareWorkoutSummary}
    />
    {shareWorkoutSummary && (
      <ShareWorkoutSheet
        open={showShareSheet}
        onOpenChange={setShowShareSheet}
        summary={shareWorkoutSummary}
        alreadyPosted={alreadyPosted}
        onPostToFeed={() => {
          setShowShareSheet(false);
          setShowShareModal(true);
        }}
      />
    )}
    <AthletePortalLayout showHeader={false} hideBottomNav>
      {/* Own header (back, what and when, the rest behind "⋯"), so there's one bar, not two */}
      <header className="sticky top-0 z-40 bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-lg items-center gap-3 px-4 lg:max-w-5xl">
          <BackButton className="!h-10 w-10" onClick={() => navigate("/athlete/calendar")} label={t.athlete.workoutView.goBack} />
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-sm font-semibold">{t.workoutMeta.types[workout.type] ?? workout.type}</p>
            {date && <p className="text-xs text-muted-foreground first-letter:uppercase">{formatDate(date, "weekdayShort", language)}</p>}
          </div>
          <ActionMenu
            title={workout.name}
            items={[
              { icon: ClipboardList, label: t.athlete.workoutView.checklist, onClick: () => setShowChecklistDrawer(true) },
              // Done without logging sets; it asks first
              { icon: CheckCircle2, label: t.athlete.workoutView.markAsDone, onClick: handleToggleComplete, loading: completing, hidden: !isStrength || isCompleted },
              { icon: Circle, label: t.athlete.workoutView.markIncomplete, onClick: handleToggleComplete, loading: completing, hidden: isStrength || !isCompleted },
              { icon: RotateCcw, label: t.athlete.workoutView.resetWorkout, onClick: () => setShowResetConfirm(true), loading: resetting, destructive: true, hidden: !isStrength || !isCompleted },
            ]}
          >
            <Button type="button" variant="outline" size="icon" aria-label={t.common.actions}>
              <MoreHorizontal />
            </Button>
          </ActionMenu>
        </div>
      </header>

      <div className="mx-auto w-full max-w-lg px-4 pt-3 pb-32 lg:grid lg:max-w-5xl lg:grid-cols-2 lg:items-start lg:gap-10 lg:pb-10">
        <div className="space-y-5 lg:sticky lg:top-20">
          {isCompleted ? (
            // The real numbers, in the same card as the feed
            <div className="space-y-3">
              <div className="overflow-hidden rounded-[28px] border">
                <WorkoutSummaryCard summary={buildWorkoutSummary(assignment, allAssignments)} variant="poster" />
              </div>
              {/* The sets/steps actually done live on the activity page (same data, one place) */}
              <Button type="button" variant="outline" className="!h-12 w-full rounded-full !text-base font-semibold" onClick={() => navigate(`/athlete/activity/${assignment.id}`)}>
                {t.athlete.workoutView.viewDone}
              </Button>
            </div>
          ) : (
            <>
              <h1 className="pt-2 text-center text-2xl font-bold leading-tight text-balance wrap-break-word">{workout.name}</h1>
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
                <PlanViz workout={workout} label={t.athlete.workoutView.stagesChart.replace("{{n}}", String(workout.stages?.length ?? 0))} />
              )}
            </>
          )}

          {workout.notes?.trim() && (
            <Card className="rounded-[28px] px-5 py-4">
              <p className="text-sm font-semibold text-primary-ink">{t.athlete.workoutView.fromCoach}</p>
              <p className="mt-0.5 whitespace-pre-wrap">{workout.notes}</p>
            </Card>
          )}

          {/* The one thing to do: always in reach on a phone, under the numbers on a computer */}
          <div className="fixed inset-x-0 bottom-0 z-30 bg-linear-to-t from-background from-60% to-transparent px-4 pt-8 pb-[max(0.75rem,env(safe-area-inset-bottom))] lg:static lg:bg-none lg:p-0">
            <div className="mx-auto flex max-w-lg gap-3">
              {isStrength && (
                <Button type="button" variant={isCompleted ? "outline" : "default"} className={bigButton} onClick={() => navigate(`/athlete/workout/${id}/session`)}>
                  {!isCompleted && <Play className="fill-current" />}
                  {isCompleted ? t.athlete.workoutView.resumeShort : draftProgress ? t.athlete.workoutView.resumeWorkout : t.athlete.workoutView.startWorkout}
                  {draftProgress && !isCompleted && <span className="text-base font-semibold tabular-nums opacity-75">{draftProgress.percent}%</span>}
                </Button>
              )}
              {isCompleted ? (
                <Button type="button" className={bigButton} onClick={handleOpenShare}>
                  <Share2 />
                  {t.athlete.share.button}
                </Button>
              ) : (
                !isStrength && (
                  <Button type="button" className={bigButton} onClick={handleToggleComplete} disabled={completing}>
                    {completing ? <Loader2 className="animate-spin" /> : <Check strokeWidth={3} />}
                    {t.athlete.workoutView.completeWorkout}
                  </Button>
                )
              )}
            </div>
          </div>
        </div>

        <div className="mt-6 lg:mt-0">
          {isStrength ? (
            <div className="space-y-2.5">
              {workout.exercises?.map((item) => <ExerciseItem key={item.id} item={item} exercise={getExerciseByIdOrName(item)} />)}
            </div>
          ) : (
            <StageTimeline stages={workout.stages} sport={sportKey(workout.type)} workoutType={workout.type} zones={zones} t={t} />
          )}
        </div>
      </div>

      <ResponsiveConfirm
        open={showResetConfirm}
        onOpenChange={setShowResetConfirm}
        title={t.athlete.workoutView.resetConfirmTitle}
        description={t.athlete.workoutView.resetConfirmDescription}
        cancelLabel={t.athlete.workoutView.resetConfirmCancel}
        confirmLabel={t.athlete.workoutView.resetConfirmConfirm}
        destructive
        loading={resetting}
        onConfirm={handleReset}
      />

      <ResponsiveConfirm
        open={showMarkDoneConfirm}
        onOpenChange={setShowMarkDoneConfirm}
        title={t.athlete.workoutView.markDoneTitle}
        description={t.athlete.workoutView.markDoneDescription}
        cancelLabel={t.athlete.workoutView.markDoneCancel}
        confirmLabel={t.athlete.workoutView.markDoneConfirm}
        loading={completing}
        onConfirm={() => applyToggleComplete(true)}
      />

      {/* Activity Data Drawer for endurance workouts */}
      <ResponsiveModal
        open={showActivityDrawer}
        onOpenChange={setShowActivityDrawer}
        title={t.athlete.workoutView.activityDataTitle}
        description={t.athlete.workoutView.activityDataDesc}
        footer={
          <ModalActions>
            <Button variant="outline" onClick={() => handleSaveActivityData(true)} disabled={completing}>
              {t.athlete.workoutView.skipAndComplete}
            </Button>
            <Button onClick={() => handleSaveActivityData(false)} disabled={completing}>
              {completing && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.athlete.workoutView.saveAndComplete}
            </Button>
          </ModalActions>
        }
      >
          <div className="space-y-4">
            {/* HH:MM:SS time input */}
            <div className="space-y-1.5">
              <Label htmlFor="elapsed-time">{t.athlete.workoutView.elapsedTime}</Label>
              <Input
                id="elapsed-time"
                placeholder="h:mm:ss"
                inputMode="numeric"
                autoComplete="off"
                aria-invalid={elapsedInvalid}
                aria-describedby={elapsedInvalid ? "elapsed-time-error" : undefined}
                value={activityForm.elapsedTime}
                onBlur={() =>
                  setActivityForm((f) => ({ ...f, elapsedTime: normalizeDurationInput(f.elapsedTime) }))
                }
                onChange={(e) => {
                  const typed = nextDurationInput(activityForm.elapsedTime, e.target.value, elapsedMode.current);
                  elapsedMode.current = typed.mode;
                  const elapsedTime = typed.value;
                  setActivityForm((f) => {
                    const next = { ...f, elapsedTime };
                    if (!next.paceManuallyEdited) {
                      if (assignment?.workout.type === "cycling") {
                        next.avgSpeed = deriveSpeed(elapsedTime, f.distance);
                      } else {
                        next.avgPace = derivePace(elapsedTime, f.distance, assignment?.workout.type ?? "");
                      }
                    }
                    return next;
                  });
                }}
              />
              {elapsedInvalid && (
                <p id="elapsed-time-error" className="text-xs text-destructive-ink">
                  {t.athlete.workoutView.elapsedTimeInvalid}
                </p>
              )}
            </div>

            {/* Distance */}
            <div className="space-y-1.5">
              <Label htmlFor="distance">
                {assignment?.workout.type === "swimming"
                  ? t.athlete.workoutView.distanceM
                  : t.athlete.workoutView.distanceKm}
              </Label>
              <Input
                id="distance"
                type="number"
                inputMode="decimal"
                placeholder={assignment?.workout.type === "swimming" ? t.athlete.workoutView.distanceSwimPlaceholder : t.athlete.workoutView.distancePlaceholder}
                value={activityForm.distance}
                onChange={(e) => {
                  const distance = e.target.value;
                  setActivityForm((f) => {
                    const next = { ...f, distance };
                    if (!next.paceManuallyEdited) {
                      if (assignment?.workout.type === "cycling") {
                        next.avgSpeed = deriveSpeed(f.elapsedTime, distance);
                      } else {
                        next.avgPace = derivePace(f.elapsedTime, distance, assignment?.workout.type ?? "");
                      }
                    }
                    return next;
                  });
                }}
              />
            </div>

            {/* Heart Rate */}
            <div className="space-y-1.5">
              <Label htmlFor="avg-hr">{t.athlete.workoutView.avgHeartRate}</Label>
              <Input
                id="avg-hr"
                type="number"
                inputMode="numeric"
                placeholder={t.athlete.workoutView.avgHeartRatePlaceholder}
                value={activityForm.avgHeartRate}
                onChange={(e) => setActivityForm((f) => ({ ...f, avgHeartRate: e.target.value }))}
              />
            </div>

            {/* Speed (cycling) or Pace (running/swimming) */}
            {assignment?.workout.type === "cycling" ? (
              <div className="space-y-1.5">
                <Label htmlFor="avg-speed">
                  {t.athlete.workoutView.avgSpeed}
                  {activityForm.avgSpeed && !activityForm.paceManuallyEdited && (
                    <span className="ml-2 text-xs text-muted-foreground font-normal">({t.athlete.workoutView.paceCalculated})</span>
                  )}
                </Label>
                <Input
                  id="avg-speed"
                  type="number"
                  inputMode="decimal"
                  placeholder={t.athlete.workoutView.avgSpeedPlaceholder}
                  value={activityForm.avgSpeed}
                  onChange={(e) => setActivityForm((f) => ({ ...f, avgSpeed: e.target.value, paceManuallyEdited: true }))}
                  onFocus={() => setActivityForm((f) => ({ ...f, paceManuallyEdited: true }))}
                />
                <div className="space-y-1.5 pt-3">
                  <Label htmlFor="avg-power">{t.athlete.activity.metrics.avgPower} (W)</Label>
                  <Input
                    id="avg-power"
                    type="number"
                    inputMode="numeric"
                    placeholder={t.athlete.workoutView.avgPowerPlaceholder}
                    value={activityForm.avgPower}
                    onChange={(e) => setActivityForm((f) => ({ ...f, avgPower: e.target.value }))}
                  />
                </div>
              </div>
            ) : (
              <div className="space-y-1.5">
                <Label htmlFor="avg-pace">
                  {t.athlete.workoutView.avgPace}
                  {activityForm.avgPace && !activityForm.paceManuallyEdited && (
                    <span className="ml-2 text-xs text-muted-foreground font-normal">({t.athlete.workoutView.paceCalculated})</span>
                  )}
                </Label>
                <Input
                  id="avg-pace"
                  placeholder={
                    assignment?.workout.type === "swimming"
                      ? t.athlete.workoutView.avgPaceSwimPlaceholder
                      : t.athlete.workoutView.avgPaceRunPlaceholder
                  }
                  value={activityForm.avgPace}
                  onChange={(e) => setActivityForm((f) => ({ ...f, avgPace: e.target.value, paceManuallyEdited: true }))}
                  onFocus={() => setActivityForm((f) => ({ ...f, paceManuallyEdited: true }))}
                />
              </div>
            )}

          </div>
      </ResponsiveModal>

      {/* Mark Incomplete options drawer */}
      <ResponsiveModal
        open={showIncompleteDrawer}
        onOpenChange={setShowIncompleteDrawer}
        title={t.athlete.workoutView.incompleteDrawerTitle}
        size="sm"
      >
          <div className="space-y-2">
            <GlassRow
              onClick={handleEditActivityData}
            >
              <div className="h-9 w-9 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <CheckCircle2 className="h-5 w-5 text-primary" />
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm">{t.athlete.workoutView.incompleteDrawerEdit}</p>
                <p className="text-xs text-muted-foreground">{t.athlete.workoutView.incompleteDrawerEditDesc}</p>
              </div>
            </GlassRow>
            <GlassRow
              onClick={handleMarkIncomplete}
              disabled={completing}
            >
              <div className="h-9 w-9 rounded-lg bg-destructive/10 flex items-center justify-center shrink-0">
                {completing ? <Loader2 className="h-5 w-5 animate-spin text-destructive" /> : <Circle className="h-5 w-5 text-destructive" />}
              </div>
              <div className="min-w-0">
                <p className="font-semibold text-sm text-destructive">{t.athlete.workoutView.incompleteDrawerReset}</p>
                <p className="text-xs text-muted-foreground">{t.athlete.workoutView.incompleteDrawerResetDesc}</p>
              </div>
            </GlassRow>
          </div>
      </ResponsiveModal>

    {user && (
      <WorkoutChecklistDrawer
        open={showChecklistDrawer}
        onOpenChange={setShowChecklistDrawer}
        assignmentId={assignment.id}
        userId={user.uid}
        workoutType={workout.type}
      />
    )}
    </AthletePortalLayout>
    </>
  );
};

export default AthleteWorkoutView;

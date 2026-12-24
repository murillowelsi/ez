import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { CloseButton } from "@/components/CloseButton";
import { openRepsLoop, workoutExerciseTitle } from "@/data/openReps";
import { Button } from "@/components/glass/AppButton";
import { Spinner } from "@/components/ui/spinner";
import { useAuth } from "@/contexts/AuthContext";
import { CreatePostModal } from "@/components/timeline/CreatePostModal";
import { createMentionNotifications, createTimelinePost } from "@/services/timelineService";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { getAllExercises } from "@/services/exercisesService";
import {
  completeWorkoutWithProgress,
  getAssignmentsWithWorkoutsByAthlete,
  updateAssignmentFeedback,
} from "@/services/workoutAssignmentsService";
import SessionSummary, { type SessionSummaryData } from "@/components/athlete/SessionSummary";
import ShareWorkoutSheet from "@/components/athlete/ShareWorkoutSheet";
import type { ComposerResult, SummaryHighlight, WorkoutSummary } from "@/types/timeline";
import type { Exercise, WorkoutExercise } from "@/types/exercise";
import type { AssignmentWithWorkout, SetProgressData } from "@/types/workoutAssignment";
import {
  buildBestByExercise,
  computeStrengthVolume,
  formatWeight,
  isPersonalRecord,
  isWorkingSet,
  parseNum,
  type ExerciseBest,
} from "@/utils/strengthStats";
import { ExerciseThumb, exerciseMedia } from "@/components/athlete/session/ExerciseMedia";
import { RestFocus } from "@/components/athlete/session/RestFocus";
import { SessionList } from "@/components/athlete/session/SessionList";
import { SetFocus } from "@/components/athlete/session/SetFocus";
import { asksForLoad, nextOpenSet, type SetPosition } from "@/utils/focusSession";
import { useVisualViewport } from "@/hooks/useVisualViewport";
import { useWakeLock } from "@/hooks/useWakeLock";
import { cancelRestPush, scheduleRestPush } from "@/services/restTimerPush";
import {
  clearSessionDraft,
  loadSessionDraft,
  saveSessionDraft,
  type RestState,
} from "@/lib/sessionDraft";
import { Check, List, Timer } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { formatHold, parseTimedReps } from "@/utils/timedReps";
import { useNavigate, useParams } from "react-router-dom";
import { ListSkeleton } from "@/components/feedback/skeletons";
import { expectsLoad, suggestSet, type SuggestedSet } from "@/utils/setSuggestion";

// Types for tracking workout progress
interface SetProgress {
  setNumber: number;
  reps: string;
  weight: string;
  completed: boolean;
  time: number; // Legacy per-set stopwatch; kept so saved data keeps its shape
  warmup?: boolean;
}

interface ExerciseProgress {
  exerciseId: string;
  sets: SetProgress[];
}

const DEFAULT_REST_SECONDS = 60;
const SAVE_TIMEOUT_MS = 4000;

/** Resolves "done" if the promise settles in time, else "pending" (it keeps running). */
const settleWithin = (promise: Promise<unknown>, ms: number): Promise<"done" | "pending"> =>
  Promise.race([
    promise.then(() => "done" as const),
    new Promise<"pending">((resolve) => setTimeout(() => resolve("pending"), ms)),
  ]);

type SetSuggestion = SuggestedSet;

/**
 * Most recent logged sets per exercise from the athlete's other completed
 * sessions. Only sets with reps or weight count, so empty ticks don't hide
 * older real data.
 */
const buildPreviousSets = (assignments: AssignmentWithWorkout[], currentId: string) => {
  const previous = new Map<string, SetProgressData[]>();
  const done = assignments
    .filter((a) => a.id !== currentId && a.completedAt && a.progressData?.length)
    .sort((a, b) => b.completedAt!.getTime() - a.completedAt!.getTime());
  for (const a of done) {
    for (const p of a.progressData ?? []) {
      if (previous.has(p.exerciseId)) continue;
      const logged = p.sets.filter((s) => !s.warmup && (s.reps.trim() || s.weight.trim()));
      if (logged.length) previous.set(p.exerciseId, logged);
    }
  }
  return previous;
};

// "8 to 12" / "8-12" / "10" are rep counts; anything else ("10 minutos 3% inclinação") is shown as written
const REP_RANGE = /^\s*\d+(\s*(-|–|to|a|até)\s*\d+)?\s*$/i;

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const formatPrescription = (we: WorkoutExercise, t: any) => {
  const reps = (we.reps || "10").trim();
  const hold = parseTimedReps(reps);
  const repsText = hold
    ? formatHold(hold)
    : REP_RANGE.test(reps) ? `${reps.replace(/\s*(-|–|to|a|até)\s*/i, "–")} reps` : reps;
  const parts = [`${we.sets} × ${repsText}`];
  // Coach's suggested load: "20" → "20 kg", free text ("peso corporal") as written
  if (we.weight?.trim()) parts.push(/^\d+([.,]\d+)?$/.test(we.weight.trim()) ? `${we.weight.trim()} kg` : we.weight.trim());
  if (we.restSeconds > 0) parts.push(`${we.restSeconds}s ${String(t.athlete.session.rest).toLowerCase()}`);
  return parts.join(" · ");
};

// Coach target as a rep count: "10" → "10", "8 a 12" → "12" (top of the range is the goal)
const repsFromTarget = (target: string): string => {
  if (!REP_RANGE.test(target)) return "";
  const numbers = target.match(/\d+/g) ?? [];
  return numbers.length ? numbers[numbers.length - 1] : "";
};

// Short double beep for the end of a rest. The AudioContext must be created
// from a user gesture on iOS, so it's unlocked when a set is ticked.
const playRestBeep = (ctx: AudioContext | null) => {
  if (!ctx) return;
  [0, 0.25].forEach((offset) => {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime + offset);
    gain.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + offset + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + offset + 0.18);
    osc.connect(gain).connect(ctx.destination);
    osc.start(ctx.currentTime + offset);
    osc.stop(ctx.currentTime + offset + 0.2);
  });
};

// Format time as MM:SS
const formatTime = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
};

const StrengthWorkoutSession = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, displayName, photoURL, userRole } = useAuth();
  const { t, language } = useLanguage();
  const { toast } = useToast();

  // State
  const [assignment, setAssignment] = useState<AssignmentWithWorkout | null>(null);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showSaveConfirm, setShowSaveConfirm] = useState(false);
  // The recap must wait until the "Finish workout?" drawer has fully closed:
  // while a modal drawer is open the page ignores taps, so the first tap on the
  // recap would only dismiss the (already hidden) drawer.
  const [saveConfirmClosed, setSaveConfirmClosed] = useState(true);
  useEffect(() => {
    if (showSaveConfirm) {
      setSaveConfirmClosed(false);
      return;
    }
    if (saveConfirmClosed) return;
    // Fallback in case the close animation never reports its end
    const id = window.setTimeout(() => setSaveConfirmClosed(true), 600);
    return () => window.clearTimeout(id);
  }, [showSaveConfirm, saveConfirmClosed]);
  const [showShareModal, setShowShareModal] = useState(false);
  const [shareCaption, setShareCaption] = useState("");
  const [shareSummary, setShareSummary] = useState<WorkoutSummary | undefined>();
  const [showShareSheet, setShowShareSheet] = useState(false);
  const postedRef = useRef(false);
  // Workout session state. Time is derived from timestamps (not counted with
  // setInterval) so it stays correct when iOS freezes the page while the
  // screen is locked or the app is in the background.
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [rest, setRest] = useState<RestState | null>(null);
  const [showExitConfirm, setShowExitConfirm] = useState(false);
  const [summary, setSummary] = useState<SessionSummaryData | null>(null);
  const [finishing, setFinishing] = useState(false);
  // Last logged sets per exerciseId from the athlete's other completed sessions
  // One fixed screen with one scroller: the page itself never scrolls, so on iOS the bars can't drift
  // off (keyboard) and the last exercises are always reachable
  useVisualViewport();
  // The set on screen. It moves on by itself after each finished set; the athlete can go to any other.
  const [position, setPosition] = useState<SetPosition | null>(null);
  // During a rest the clock takes the screen, unless the athlete went to look at a set
  const [lookingAtSet, setLookingAtSet] = useState(false);
  const [lastDone, setLastDone] = useState<SetPosition | null>(null);
  const [showList, setShowList] = useState(false);
  const [previousSets, setPreviousSets] = useState<Map<string, SetProgressData[]>>(new Map());
  // Heaviest previous working set per exerciseId, to flag new PRs
  const [bestByExercise, setBestByExercise] = useState<Map<string, ExerciseBest>>(new Map());
  const [exerciseProgress, setExerciseProgress] = useState<Map<string, ExerciseProgress>>(
    new Map()
  );
  const isWorkoutStarted = startedAt !== null;
  const totalElapsedTime = startedAt ? Math.max(0, Math.floor((now - startedAt) / 1000)) : 0;

  // Set once the session is saved or discarded so the autosave stops writing
  const finishedRef = useRef(false);
  const audioCtxRef = useRef<AudioContext | null>(null);

  useWakeLock(isWorkoutStarted);

  // Load data (restoring an on-device draft if the session was interrupted)
  useEffect(() => {
    const loadData = async () => {
      if (!user || !id) return;

      try {
        const assignments = await getAssignmentsWithWorkoutsByAthlete(user.uid);
        const found = assignments.find((a) => a.id === id);
        if (found && found.workout.type === "strength") {
          setAssignment(found);
          setPreviousSets(buildPreviousSets(assignments, id));
          setBestByExercise(
            buildBestByExercise(assignments.filter((a) => a.id !== id && a.completedAt))
          );

          // Load exercises
          try {
            const allExercises = await getAllExercises();
            setExercises(allExercises);
          } catch (e) {
            console.error("Error loading exercises:", e);
          }

          const draft = loadSessionDraft(id);
          // A draft older than the last save belongs to a session that was already finished
          const useDraft =
            !!draft && (!found.completedAt || draft.updatedAt > found.completedAt.getTime());

          // Initialize progress for each exercise: draft > saved data > empty sets
          const initialProgress = new Map<string, ExerciseProgress>();
          found.workout.exercises?.forEach((we) => {
            const drafted = useDraft ? draft.progress[we.id] : undefined;
            if (drafted) {
              initialProgress.set(we.id, {
                exerciseId: drafted.exerciseId,
                sets: drafted.sets.map((s) => ({ ...s, time: s.time ?? 0 })),
              });
              return;
            }
            const saved = found.progressData?.find((p) => p.exerciseId === we.exerciseId);
            const sets: SetProgress[] = saved
              ? saved.sets.map((s) => ({
                  setNumber: s.setNumber,
                  reps: s.reps,
                  weight: s.weight,
                  completed: s.completed,
                  time: s.time ?? 0,
                  warmup: s.warmup ?? false,
                }))
              : Array.from({ length: we.sets }, (_, i) => ({
                  setNumber: i + 1,
                  reps: "",
                  weight: "",
                  completed: false,
                  time: 0,
                }));
            initialProgress.set(we.id, {
              exerciseId: we.exerciseId,
              sets,
            });
          });
          setExerciseProgress(initialProgress);
          const order = (found.workout.exercises ?? []).map((we) => we.id);
          const resting = useDraft && draft.rest && draft.rest.endsAt > Date.now() ? draft.rest : null;
          setPosition(
            resting
              ? { exerciseId: resting.nextExerciseId, setIndex: resting.nextSetIndex }
              : nextOpenSet(order, (weId) => initialProgress.get(weId)?.sets ?? [])
          );

          // Start (or resume) the clock
          if (useDraft) {
            setStartedAt(draft.startedAt);
            if (resting) setRest(resting);
            toast({ title: t.athlete.session.draftRestored });
          } else {
            // Resuming a saved workout continues from its recorded time
            setStartedAt(Date.now() - (found.totalTime ?? 0) * 1000);
          }
          setNow(Date.now());
        }
      } catch (error) {
        console.error("Error loading workout:", error);
        toast({
          title: t.common.error,
          description: t.athlete.toast.sessionLoadError,
          variant: "destructive",
        });
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [user, id, toast]);

  // Tick once a second for display, and immediately when the page comes back
  useEffect(() => {
    if (!isWorkoutStarted) return;
    const tick = () => setNow(Date.now());
    const interval = setInterval(tick, 1000);
    const onVisibility = () => {
      if (document.visibilityState === "visible") tick();
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isWorkoutStarted]);

  // Autosave the session on this device after every change
  useEffect(() => {
    if (!id || !startedAt || finishedRef.current || exerciseProgress.size === 0) return;
    saveSessionDraft(id, {
      startedAt,
      progress: Object.fromEntries(exerciseProgress),
      rest,
    });
  }, [id, startedAt, exerciseProgress, rest]);

  // Screen locked / app backgrounded mid-rest: ask the server to push when the
  // rest ends; cancel it as soon as the athlete is back in the app.
  const restRef = useRef<RestState | null>(null);
  restRef.current = rest;
  useEffect(() => {
    if (!isWorkoutStarted) return;
    let scheduled = false;
    const onVisibility = () => {
      const current = restRef.current;
      if (document.visibilityState === "hidden" && current) {
        const remaining = Math.ceil((current.endsAt - Date.now()) / 1000);
        if (remaining > 3) {
          const next = assignment?.workout.exercises?.find((we) => we.id === current.nextExerciseId);
          const nextName = next ? workoutExerciseTitle(next, getExerciseByIdOrName(next)) : "";
          scheduleRestPush(
            remaining,
            t.athlete.session.restDone,
            nextName
              ? t.athlete.session.restNext.replace("{{name}}", nextName).replace("{{set}}", String(current.nextSetIndex + 1))
              : "",
            `/athlete/workout/${id}/session`
          );
          scheduled = true;
        }
      } else if (document.visibilityState === "visible" && scheduled) {
        cancelRestPush();
        scheduled = false;
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isWorkoutStarted, assignment, id, t]);

  // End of rest: the next set takes the screen, with a vibration (Android) and a beep
  useEffect(() => {
    if (!rest || now < rest.endsAt) return;
    setRest(null);
    if ("vibrate" in navigator) navigator.vibrate([200, 100, 200]);
    playRestBeep(audioCtxRef.current);
  }, [now, rest]);

  // Load the next movement during the rest, so it is moving when its turn comes
  const restNextId = rest?.nextExerciseId;
  useEffect(() => {
    const item = assignment?.workout.exercises?.find((we) => we.id === restNextId);
    const animation = item && exerciseMedia(item, exercises.find((e) => e.id === item.exerciseId)).animation;
    if (animation) new Image().src = openRepsLoop(animation);
  }, [restNextId, assignment, exercises]);

  const restRemainingSec = rest ? Math.max(0, Math.ceil((rest.endsAt - now) / 1000)) : 0;

  const handleAdjustRest = useCallback((deltaSec: number) => {
    setRest((prev) => {
      if (!prev) return prev;
      const endsAt = prev.endsAt + deltaSec * 1000;
      if (endsAt <= Date.now()) return null;
      return { ...prev, endsAt, durationSec: Math.max(1, prev.durationSec + deltaSec) };
    });
    setNow(Date.now());
  }, []);

  const handleSkipRest = useCallback(() => setRest(null), []);

  // Cancel workout — ask whether to keep the draft for later or discard it
  const handleCancel = () => setShowExitConfirm(true);

  // Browser / system back during the session opens the leave sheet instead of
  // leaving: a guard entry with the same URL is pushed on start, and popping it
  // re-arms it. Leaving replaces the guard so it doesn't linger in history.
  const backGuardRef = useRef(false);
  const sessionActive = isWorkoutStarted && !summary;
  useEffect(() => {
    if (!sessionActive) return;
    if (!backGuardRef.current) {
      window.history.pushState({ ...window.history.state, sessionGuard: true }, "");
      backGuardRef.current = true;
    }
    const onPopState = () => {
      if (finishedRef.current) return;
      window.history.pushState({ ...window.history.state, sessionGuard: true }, "");
      setShowExitConfirm(true);
    };
    window.addEventListener("popstate", onPopState);
    return () => window.removeEventListener("popstate", onPopState);
  }, [sessionActive]);

  const leaveTo = useCallback(
    (to: string) => {
      const replace = backGuardRef.current;
      backGuardRef.current = false;
      navigate(to, { replace });
    },
    [navigate]
  );

  const handleExitKeep = () => {
    finishedRef.current = true;
    setShowExitConfirm(false);
    leaveTo(`/athlete/workout/${id}`);
  };

  const handleExitDiscard = () => {
    finishedRef.current = true;
    if (id) clearSessionDraft(id);
    setShowExitConfirm(false);
    leaveTo(`/athlete/workout/${id}`);
  };

  // Save workout
  const handleSave = async () => {
    if (!assignment) return;

    setSaving(true);
    try {
      // Convert exercise progress to the format expected by the service
      const progressData = Array.from(exerciseProgress.entries()).map(
        ([, progress]) => ({
          exerciseId: progress.exerciseId,
          sets: progress.sets.map((set) => ({
            setNumber: set.setNumber,
            reps: set.reps,
            weight: set.weight,
            completed: set.completed,
            time: set.time,
            ...(set.warmup ? { warmup: true } : {}),
          })),
        })
      );

      const completionPercentage = getCompletionPercentage();
      const elapsed = totalElapsedTime;

      // Offline, Firestore queues the write (persistent cache) and the promise
      // only settles once it reaches the server — don't block the athlete on it.
      const result = await settleWithin(
        completeWorkoutWithProgress(assignment.id, progressData, completionPercentage, elapsed),
        SAVE_TIMEOUT_MS
      );

      finishedRef.current = true;
      clearSessionDraft(assignment.id);
      setRest(null);
      setStartedAt(null);

      if (result === "pending") {
        toast({ title: t.athlete.session.savedOffline });
      }

      // Recap: working sets, volume and new personal records
      const { sets: workingSets, volume } = computeStrengthVolume(progressData);
      const records: SessionSummaryData["records"] = [];
      assignment.workout.exercises?.forEach((we) => {
        const sets = exerciseProgress.get(we.id)?.sets ?? [];
        const best = bestByExercise.get(we.exerciseId);
        const top = sets
          .filter((set) => isPersonalRecord(set, best))
          .sort((a, b) => parseNum(b.weight) - parseNum(a.weight) || parseNum(b.reps) - parseNum(a.reps))[0];
        if (top) {
          records.push({
            exercise: workoutExerciseTitle(we, getExerciseByIdOrName(we)),
            value: `${top.weight} kg × ${top.reps || "–"}`,
          });
        }
      });
      setShowSaveConfirm(false);
      setSummary({
        workoutName: assignment.workout.name,
        elapsed: formatTime(elapsed),
        workingSets,
        totalSets: progressData.reduce((sum, ex) => sum + ex.sets.length, 0),
        volumeKg: volume,
        records,
      });

      // Feed post: full workout card + a natural caption
      const highlights: SummaryHighlight[] = (assignment.workout.exercises ?? [])
        .map((we) => {
          const sets = (exerciseProgress.get(we.id)?.sets ?? []).filter(
            (set) => isWorkingSet(set) && parseNum(set.weight) > 0
          );
          const top = sets.sort(
            (a, b) => parseNum(b.weight) - parseNum(a.weight) || parseNum(b.reps) - parseNum(a.reps)
          )[0];
          if (!top) return null;
          const pr = isPersonalRecord(top, bestByExercise.get(we.exerciseId));
          return {
            name: workoutExerciseTitle(we, getExerciseByIdOrName(we)),
            value: `${top.weight} kg × ${top.reps || "–"}`,
            ...(pr ? { pr: true } : {}),
            weight: parseNum(top.weight),
          };
        })
        .filter((h): h is SummaryHighlight & { weight: number } => !!h)
        // PRs first, then the heaviest lifts
        .sort((a, b) => Number(!!b.pr) - Number(!!a.pr) || b.weight - a.weight)
        .slice(0, 3)
        .map(({ weight: _weight, ...h }) => h);

      setShareSummary({
        workoutName: assignment.workout.name,
        workoutType: "strength",
        elapsedTime: elapsed,
        completionPercentage,
        volumeKg: Math.round(volume),
        workingSets,
        totalSets: progressData.reduce((sum, ex) => sum + ex.sets.length, 0),
        records: records.length,
        highlights,
      });

      const captionParts = [t.athlete.session.shareCaptionTitle.replace("{{name}}", assignment.workout.name)];
      if (records.length) {
        captionParts.push(
          (records.length === 1 ? t.athlete.session.shareCaptionRecord : t.athlete.session.shareCaptionRecords).replace(
            "{{n}}",
            String(records.length)
          )
        );
      }
      setShareCaption(captionParts.join(" · "));
    } catch (error) {
      console.error("Error saving workout:", error);
      toast({
        title: t.common.error,
        description: t.athlete.toast.sessionSaveError,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const saveFeedback = (feedback: { rpe?: number; notes: string }) => {
    if (!assignment) return Promise.resolve();
    return settleWithin(
      updateAssignmentFeedback(assignment.id, { rpe: feedback.rpe, athleteNotes: feedback.notes.trim() }).catch(
        (error) => console.error("Error saving feedback:", error)
      ),
      SAVE_TIMEOUT_MS
    );
  };

  const handleFinishSummary = async (feedback: { rpe?: number; notes: string }) => {
    setFinishing(true);
    await saveFeedback(feedback);
    setFinishing(false);
    leaveTo("/athlete");
  };

  const handleShareSummary = (feedback: { rpe?: number; notes: string }) => {
    saveFeedback(feedback);
    // Effort shows on the card; the note is private, for the coach only
    setShareSummary((prev) => (prev && feedback.rpe !== undefined ? { ...prev, rpe: feedback.rpe } : prev));
    setShowShareSheet(true);
  };

  // Update set
  const handleUpdateSet = useCallback(
    (exerciseId: string, setIndex: number, field: "reps" | "weight", value: string) => {
      setExerciseProgress((prev) => {
        const newMap = new Map(prev);
        const progress = newMap.get(exerciseId);
        if (progress) {
          const newSets = [...progress.sets];
          newSets[setIndex] = { ...newSets[setIndex], [field]: value };
          newMap.set(exerciseId, { ...progress, sets: newSets });
        }
        return newMap;
      });
    },
    []
  );

  const findNextSet = useCallback(
    (progressMap: Map<string, ExerciseProgress>, from: SetPosition | null) =>
      nextOpenSet(
        (assignment?.workout.exercises ?? []).map((we) => we.id),
        (weId) => progressMap.get(weId)?.sets ?? [],
        from
      ),
    [assignment]
  );

  // What to prefill for a set: the same set from the last session, else the
  // last filled set of this session, else the coach's target reps. A load the
  // athlete already used today wins over last session's, so it carries forward.
  const getSuggestion = useCallback(
    (progressMap: Map<string, ExerciseProgress>, workoutExerciseId: string, setIndex: number): SetSuggestion | null => {
      const progress = progressMap.get(workoutExerciseId);
      if (!progress) return null;
      // Warm-up sets are lighter on purpose, so they never seed the next set
      const earlier = progress.sets
        .slice(0, setIndex)
        .reverse()
        .find((s) => !s.warmup && (s.reps || s.weight));
      const history = previousSets.get(progress.exerciseId);
      const prev = history?.length ? history[Math.min(setIndex, history.length - 1)] : undefined;
      const we = assignment?.workout.exercises?.find((x) => x.id === workoutExerciseId);
      const target = we?.reps ?? "";
      const hold = parseTimedReps(target);
      // Last value of the athlete → coach target → empty (never "0"); see utils/setSuggestion
      return suggestSet({
        earlier,
        history: prev,
        targetReps: hold ? formatHold(hold) : repsFromTarget(target),
        targetWeight: we?.weight,
      });
    },
    [previousSets, assignment]
  );

  const updateSet = useCallback(
    (workoutExerciseId: string, setIndex: number, patch: (set: SetProgress) => SetProgress) => {
      setExerciseProgress((prev) => {
        const newMap = new Map(prev);
        const progress = newMap.get(workoutExerciseId);
        if (progress?.sets[setIndex]) {
          const newSets = [...progress.sets];
          newSets[setIndex] = patch(newSets[setIndex]);
          newMap.set(workoutExerciseId, { ...progress, sets: newSets });
        }
        return newMap;
      });
    },
    []
  );

  // − and + count from the typed value, else from the suggestion
  const handleStep = useCallback(
    (workoutExerciseId: string, setIndex: number, field: "reps" | "weight", delta: number) => {
      const suggested = getSuggestion(exerciseProgress, workoutExerciseId, setIndex)?.[field] ?? "";
      updateSet(workoutExerciseId, setIndex, (set) => {
        const base = set[field] || suggested;
        return { ...set, [field]: formatWeight(Math.max(0, parseNum(base) + delta), base) };
      });
    },
    [exerciseProgress, getSuggestion, updateSet]
  );

  const handleToggleWarmup = useCallback(
    (workoutExerciseId: string, setIndex: number) =>
      updateSet(workoutExerciseId, setIndex, (set) => ({ ...set, warmup: !set.warmup })),
    [updateSet]
  );

  // Same set from the last session (last logged set when this session has more)
  const getPreviousSet = useCallback(
    (exerciseId: string, setIndex: number): SetProgressData | null => {
      const history = previousSets.get(exerciseId);
      return history?.length ? history[Math.min(setIndex, history.length - 1)] : null;
    },
    [previousSets]
  );

  // Creating the sound can hold the page up, so it is done while the workout loads. iOS only lets it
  // play after a tap, and a rest and a timed set end without one: each finished set resumes it.
  useEffect(() => {
    try {
      audioCtxRef.current = new AudioContext();
    } catch {
      audioCtxRef.current = null;
    }
    return () => {
      audioCtxRef.current?.close().catch(() => {});
      audioCtxRef.current = null;
    };
  }, []);
  const unlockSound = useCallback(() => {
    audioCtxRef.current?.resume().catch(() => {});
  }, []);

  // Toggle set complete — ticking a set starts the rest countdown
  const handleToggleSetComplete = useCallback(
    (exerciseId: string, setIndex: number) => {
      unlockSound();

      const current = exerciseProgress.get(exerciseId);
      if (!current?.sets[setIndex]) return;
      const nowCompleted = !current.sets[setIndex].completed;

      const newMap = new Map(exerciseProgress);
      const newSets = [...current.sets];
      let ticked = { ...newSets[setIndex], completed: nowCompleted };
      // One-tap logging: an empty set takes the suggested values instead of being saved blank
      if (nowCompleted && (!ticked.reps || !ticked.weight)) {
        const suggestion = getSuggestion(exerciseProgress, exerciseId, setIndex);
        if (suggestion) {
          ticked = {
            ...ticked,
            reps: ticked.reps || suggestion.reps,
            weight: ticked.weight || suggestion.weight,
          };
        }
      }
      // Nothing real to save (no reps, or no load on a loaded exercise): don't tick, ask for it
      if (nowCompleted) {
        const we = assignment?.workout.exercises?.find((x) => x.id === exerciseId);
        const prev = previousSets.get(current.exerciseId);
        const missing = !ticked.reps.trim()
          ? "reps"
          : !ticked.weight.trim() && expectsLoad({ history: prev?.[Math.min(setIndex, prev.length - 1)], targetWeight: we?.weight })
          ? "weight"
          : null;
        if (missing) {
          document.getElementById(`set-${exerciseId}-${setIndex}-${missing}`)?.focus();
          return;
        }
      }
      newSets[setIndex] = ticked;
      newMap.set(exerciseId, { ...current, sets: newSets });
      setExerciseProgress(newMap);

      if (!nowCompleted) return;
      const next = findNextSet(newMap, { exerciseId, setIndex });
      setLastDone({ exerciseId, setIndex });
      setPosition(next);
      setLookingAtSet(false);
      if (!next) {
        setRest(null);
        return;
      }
      const workoutExercise = assignment?.workout.exercises?.find((we) => we.id === exerciseId);
      const durationSec = workoutExercise?.restSeconds || DEFAULT_REST_SECONDS;
      const startNow = Date.now();
      setNow(startNow);
      setRest({
        endsAt: startNow + durationSec * 1000,
        durationSec,
        nextExerciseId: next.exerciseId,
        nextSetIndex: next.setIndex,
      });
    },
    [exerciseProgress, findNextSet, assignment, getSuggestion, previousSets, unlockSound]
  );

  // Remove last set
  const handleRemoveLastSet = useCallback((exerciseId: string) => {
    setExerciseProgress((prev) => {
      const newMap = new Map(prev);
      const progress = newMap.get(exerciseId);
      if (progress && progress.sets.length > 1) {
        newMap.set(exerciseId, {
          ...progress,
          sets: progress.sets.slice(0, -1),
        });
      }
      return newMap;
    });
  }, []);

  // Add set
  const handleAddSet = useCallback((exerciseId: string) => {
    setExerciseProgress((prev) => {
      const newMap = new Map(prev);
      const progress = newMap.get(exerciseId);
      if (progress) {
        const newSet: SetProgress = {
          setNumber: progress.sets.length + 1,
          reps: "",
          weight: "",
          completed: false,
          time: 0,
        };
        newMap.set(exerciseId, {
          ...progress,
          sets: [...progress.sets, newSet],
        });
      }
      return newMap;
    });
  }, []);

  // Helper to get exercise by ID or name (fallback for old workouts)
  const getExerciseByIdOrName = (workoutExercise: WorkoutExercise) => {
    // Try by ID first
    let exercise = exercises.find((e) => e.id === workoutExercise.exerciseId);
    // If not found, try by name
    if (!exercise && workoutExercise.exerciseName) {
      exercise = exercises.find((e) => e.name === workoutExercise.exerciseName);
    }
    return exercise;
  };

  // Calculate completion percentage
  const getCompletionPercentage = () => {
    let totalSets = 0;
    let completedSets = 0;
    exerciseProgress.forEach((progress) => {
      totalSets += progress.sets.length;
      completedSets += progress.sets.filter((s) => s.completed).length;
    });
    return totalSets > 0 ? Math.round((completedSets / totalSets) * 100) : 0;
  };

  if (loading) {
    return (
      <div className="min-h-dvh bg-background">
        <ListSkeleton className="mx-auto max-w-2xl p-4 pt-[max(1rem,env(safe-area-inset-top))]" rows={4} avatar={false} />
      </div>
    );
  }

  if (!assignment || assignment.workout.type !== "strength") {
    return (
      <div className="min-h-dvh bg-background flex flex-col items-center justify-center p-4">
        <p className="text-muted-foreground mb-4">{t.athlete.session.workoutNotFound}</p>
        <Button type="button" onClick={() => navigate("/athlete")}>{t.athlete.session.goBack}</Button>
      </div>
    );
  }

  const workout = assignment.workout;
  const completionPercentage = getCompletionPercentage();
  const allSets = Array.from(exerciseProgress.values()).flatMap((p) => p.sets);
  const completedSetCount = allSets.filter((set) => set.completed).length;
  const totalSetCount = allSets.length;

  const items = workout.exercises ?? [];
  const lookup = (weId?: string) => {
    const item = items.find((we) => we.id === weId);
    return item && { item, exercise: getExerciseByIdOrName(item), progress: exerciseProgress.get(item.id) };
  };
  const current = position && lookup(position.exerciseId);
  const currentSets = current?.progress?.sets ?? [];
  const currentIndex = Math.min(position?.setIndex ?? 0, currentSets.length - 1);
  const goTo = (to: SetPosition | null) => {
    setPosition(to);
    setLookingAtSet(true);
  };
  const setText = (weId: string, setIndex: number) => {
    const set = exerciseProgress.get(weId)?.sets[setIndex];
    const suggestion = getSuggestion(exerciseProgress, weId, setIndex);
    const weight = set?.weight || (set?.completed ? "" : suggestion?.weight);
    const reps = set?.reps || (set?.completed ? "" : suggestion?.reps);
    return [weight && `${weight} kg`, reps && (weight ? `× ${reps}` : /^\d+$/.test(reps) ? `${reps} reps` : reps)].filter(Boolean).join(" ");
  };
  const thumbOf = (weId: string, className?: string) => {
    const found = lookup(weId);
    return found && <ExerciseThumb media={exerciseMedia(found.item, found.exercise)} className={className} />;
  };
  const titleOf = (weId: string) => {
    const found = lookup(weId);
    return (found && workoutExerciseTitle(found.item, found.exercise, language)) || t.athlete.session.exerciseFallback;
  };
  const doneSet = lastDone && exerciseProgress.get(lastDone.exerciseId)?.sets[lastDone.setIndex];
  const clock = summary?.elapsed ?? formatTime(totalElapsedTime);
  const showRest = !!rest && !lookingAtSet;

  const finish = () => {
    setShowList(false);
    if (completedSetCount === totalSetCount) handleSave();
    else setShowSaveConfirm(true);
  };

  const handleSharePost = async ({ caption, imageUrls, mentions }: ComposerResult) => {
    if (!user) return;
    const authorName = displayName || user.email || "Athlete";
    const postId = await createTimelinePost(
      { caption, imageUrls, mentions, workoutSummary: shareSummary, assignmentId: assignment?.id },
      user.uid,
      authorName,
      userRole ?? "athlete",
      photoURL
    );
    if (mentions.length) {
      await createMentionNotifications(postId, mentions.map((m) => m.id), authorName, caption);
    }
    postedRef.current = true;
    toast({ title: t.timeline.postShared });
  };

  return (
    <>
    <CreatePostModal
      open={showShareModal}
      onOpenChange={(open) => {
        setShowShareModal(open);
        // Posted → done; closed without posting → back to the recap
        if (!open && postedRef.current) leaveTo("/athlete");
      }}
      onSubmit={handleSharePost}
      initialCaption={shareCaption}
      workoutSummary={shareSummary}
    />
    {shareSummary && (
      <ShareWorkoutSheet
        open={showShareSheet}
        onOpenChange={setShowShareSheet}
        summary={shareSummary}
        onPostToFeed={() => {
          setShowShareSheet(false);
          setShowShareModal(true);
        }}
      />
    )}
    {summary && saveConfirmClosed && !showShareModal && !showShareSheet && (
      <SessionSummary
        data={summary}
        t={t}
        finishing={finishing}
        onFinish={handleFinishSummary}
        onShare={handleShareSummary}
      />
    )}
    <div className="fixed inset-x-0 top-0 flex h-(--app-vh,100dvh) translate-y-(--app-vv-top,0px) flex-col bg-background">
      <header className="relative z-10 shrink-0 bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-lg items-center gap-3 px-4">
          <CloseButton onClick={handleCancel} aria-label={t.athlete.session.cancel} />
          {rest && lookingAtSet ? (
            // Looking at another set: the rest keeps counting here, tap to go back to it
            <div className="flex min-w-0 flex-1 justify-center">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setPosition({ exerciseId: rest.nextExerciseId, setIndex: rest.nextSetIndex });
                  setLookingAtSet(false);
                }}
                className="rounded-full font-bold tabular-nums"
              >
                <Timer />
                {t.athlete.session.rest} {formatTime(restRemainingSec)}
              </Button>
            </div>
          ) : (
            <div className="min-w-0 flex-1 text-center">
              <p className="truncate text-sm font-semibold">
                {current
                  ? t.athlete.session.exerciseOf
                      .replace("{{n}}", String(items.indexOf(current.item) + 1))
                      .replace("{{total}}", String(items.length))
                  : workout.name}
              </p>
              <p className="text-xs text-muted-foreground tabular-nums">
                <span className="sr-only">{t.athlete.session.totalTime} </span>
                {clock}
              </p>
            </div>
          )}
          <Button type="button" variant="outline" size="icon" aria-label={t.athlete.session.openList} onClick={() => setShowList(true)}>
            <List />
          </Button>
        </div>
        {/* One piece per exercise, filled as its sets are done */}
        <div
          role="img"
          aria-label={t.athlete.session.progressRing.replace("{{percent}}", String(completionPercentage))}
          className="mx-auto flex max-w-lg gap-1 px-4"
        >
          {items.map((we) => {
            const sets = exerciseProgress.get(we.id)?.sets ?? [];
            const share = sets.length ? sets.filter((s) => s.completed).length / sets.length : 0;
            return (
              <span key={we.id} className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/10">
                <span className="block h-full origin-left rounded-full bg-primary transition-transform duration-300" style={{ transform: `scaleX(${share})` }} />
              </span>
            );
          })}
        </div>
      </header>

    {/* One thing at a time: the set, the rest, or the end. It fits the screen; it scrolls only when the
        keyboard leaves too little room. */}
      <main className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {showRest && rest ? (
          <RestFocus
            remainingSec={restRemainingSec}
            durationSec={rest.durationSec}
            done={lastDone ? setText(lastDone.exerciseId, lastDone.setIndex) : undefined}
            isRecord={!!doneSet && isPersonalRecord(doneSet, bestByExercise.get(exerciseProgress.get(lastDone!.exerciseId)!.exerciseId))}
            next={{
              thumb: thumbOf(rest.nextExerciseId, "h-16 w-16"),
              title: titleOf(rest.nextExerciseId),
              detail: [
                t.athlete.session.setOf
                  .replace("{{n}}", String(rest.nextSetIndex + 1))
                  .replace("{{total}}", String(exerciseProgress.get(rest.nextExerciseId)?.sets.length ?? 0)),
                setText(rest.nextExerciseId, rest.nextSetIndex),
              ].filter(Boolean).join(" · "),
            }}
            onAdjust={handleAdjustRest}
            onSkip={handleSkipRest}
          />
        ) : current && currentSets[currentIndex] ? (
          <SetFocus
            key={current.item.id}
            item={current.item}
            exercise={current.exercise}
            sets={currentSets}
            setIndex={currentIndex}
            suggestion={getSuggestion(exerciseProgress, current.item.id, currentIndex)}
            previous={getPreviousSet(current.progress!.exerciseId, currentIndex)}
            target={formatPrescription(current.item, t)}
            asksLoad={asksForLoad({ item: current.item, exercise: current.exercise, history: previousSets.get(current.progress!.exerciseId), sets: currentSets })}
            onSelectSet={(setIndex) => goTo({ exerciseId: current.item.id, setIndex })}
            onChange={(field, value) => handleUpdateSet(current.item.id, currentIndex, field, value)}
            onStep={(field, delta) => handleStep(current.item.id, currentIndex, field, delta)}
            onToggleComplete={() => handleToggleSetComplete(current.item.id, currentIndex)}
            onToggleWarmup={() => handleToggleWarmup(current.item.id, currentIndex)}
            onAddSet={() => handleAddSet(current.item.id)}
            onRemoveSet={() => handleRemoveLastSet(current.item.id)}
            onHoldStart={() => {
              unlockSound();
              setRest(null);
            }}
            onBackToCurrent={() => {
              setPosition(findNextSet(exerciseProgress, { exerciseId: current.item.id, setIndex: currentIndex }));
              setLookingAtSet(false);
            }}
          />
        ) : (
          <div className="mx-auto flex h-full min-h-fit max-w-lg flex-col items-center gap-3 overflow-clip px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-center">
            <div className="flex min-h-0 flex-1 flex-col items-center justify-center gap-3">
              <span className="flex h-28 w-28 items-center justify-center rounded-full bg-success text-background">
                <Check className="h-16 w-16" strokeWidth={3} />
              </span>
              <h1 className="text-3xl font-bold">{t.athlete.session.allDone}</h1>
              <p className="text-lg text-muted-foreground tabular-nums">
                {t.athlete.session.setsDone.replace("{{done}}", String(completedSetCount)).replace("{{total}}", String(totalSetCount))}
                {" · "}
                {clock}
              </p>
            </div>
            <Button type="button" onClick={finish} disabled={saving} className="!h-14 w-full rounded-full !text-lg font-bold">
              {saving && <Spinner size="xs" />}
              {t.athlete.session.finishWorkout}
            </Button>
          </div>
        )}
      </main>

      <SessionList
        open={showList}
        onOpenChange={setShowList}
        description={t.athlete.session.setsDone.replace("{{done}}", String(completedSetCount)).replace("{{total}}", String(totalSetCount))}
        currentId={current?.item.id}
        items={() => items.map((we) => {
          const sets = exerciseProgress.get(we.id)?.sets ?? [];
          return {
            id: we.id,
            thumb: thumbOf(we.id),
            title: titleOf(we.id),
            detail: formatPrescription(we, t),
            done: sets.filter((s) => s.completed).length,
            total: sets.length,
          };
        })}
        onSelect={(weId) => {
          const open = exerciseProgress.get(weId)?.sets.findIndex((s) => !s.completed) ?? 0;
          goTo({ exerciseId: weId, setIndex: Math.max(0, open) });
          setShowList(false);
        }}
        onFinish={finish}
      />

      {/* Bottom Button - only shown during loading before auto-start */}

      <ResponsiveConfirm
        open={showExitConfirm}
        onOpenChange={setShowExitConfirm}
        title={t.athlete.session.exitTitle}
        description={t.athlete.session.exitDescription}
        cancelLabel={t.athlete.session.exitStay}
        alternative={{ label: t.athlete.session.exitDiscard, onClick: handleExitDiscard, destructive: true }}
        confirmLabel={t.athlete.session.exitKeep}
        onConfirm={handleExitKeep}
      />

      <ResponsiveConfirm
        open={showSaveConfirm}
        onOpenChange={setShowSaveConfirm}
        onAnimationEnd={(open) => {
          if (!open) setSaveConfirmClosed(true);
        }}
        title={t.athlete.session.saveConfirmTitle}
        description={
          completedSetCount < totalSetCount
            ? t.athlete.session.saveIncomplete
                .replace("{{done}}", String(completedSetCount))
                .replace("{{total}}", String(totalSetCount))
            : t.athlete.session.saveConfirmDescription
        }
        cancelLabel={t.athlete.session.saveConfirmCancel}
        confirmLabel={t.athlete.session.saveConfirmConfirm}
        loading={saving}
        onConfirm={handleSave}
      />

    </div>
    </>
  );
};

export default StrengthWorkoutSession;

import type { Exercise, WorkoutExercise } from "@/types/exercise";
import { openRepsFor } from "@/data/openReps";
import { parseTimedReps } from "@/utils/timedReps";

export interface SetPosition {
  /** workoutExercise.id */
  exerciseId: string;
  setIndex: number;
}

interface Logged {
  reps: string;
  weight: string;
}

/**
 * The set to do after `from`: the next open one of the same exercise, then of the later exercises,
 * then whatever was left open before (the athlete may have jumped ahead). Null when all are done.
 */
export function nextOpenSet(
  order: string[],
  setsOf: (exerciseId: string) => { completed: boolean }[],
  from?: SetPosition | null
): SetPosition | null {
  const start = from ? Math.max(0, order.indexOf(from.exerciseId)) : 0;
  for (let step = 0; step < order.length; step++) {
    const exerciseId = order[(start + step) % order.length];
    const sets = setsOf(exerciseId);
    const after = step === 0 && from ? from.setIndex : -1;
    const ahead = sets.findIndex((s, i) => i > after && !s.completed);
    // A set skipped earlier in this exercise still comes before moving on
    const setIndex = ahead >= 0 ? ahead : sets.findIndex((s) => !s.completed);
    if (setIndex >= 0) return { exerciseId, setIndex };
  }
  return null;
}

/** OpenReps movements done without a load */
const NO_LOAD = new Set([
  "ankle-circles", "ankle-plantar-flexion", "bench-dips", "bird-dog", "bodyweight-squat", "bodyweight-walking-lunge",
  "burpee", "chin-up", "copenhagen-plank", "crunches", "dead-bug", "glute-bridge", "hanging-leg-raise",
  "incline-treadmill-walk", "lying-leg-raise", "mountain-climber", "plank", "pullups", "push-ups", "russian-twist",
  "side-plank", "side-to-side-push-up", "single-leg-balance", "single-leg-glute-bridge", "superman", "toe-walk",
]);
const NO_LOAD_EQUIPMENT = new Set(["bodyweight", "pullupBar", "foamRoller", "bench"]);
const isNumber = (w?: string) => /\d/.test(w ?? "");

/** Whether to ask for kg. When unsure it does: hiding the field of a loaded exercise is the worse mistake. */
export function asksForLoad(input: { item: WorkoutExercise; exercise?: Exercise; history?: Logged[]; sets: Logged[] }): boolean {
  const { item, exercise, history, sets } = input;
  const used = (s: Logged) => Number(s.weight.replace(",", ".")) > 0;
  if (sets.some(used) || history?.some(used) || isNumber(item.weight)) return true;
  if (history?.length || item.weight?.trim() || parseTimedReps(item.reps)) return false;
  const animation = openRepsFor({
    videoUrl: exercise?.videoUrl || item.exerciseVideoUrl,
    exerciseId: item.exerciseId,
    exerciseDbId: exercise?.exerciseDbId,
  });
  if (animation) return !NO_LOAD.has(animation);
  return !(exercise?.equipment.includes("bodyweight") && exercise.equipment.every((e) => NO_LOAD_EQUIPMENT.has(e)));
}

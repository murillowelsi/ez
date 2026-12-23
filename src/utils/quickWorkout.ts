import {
  generateStageId,
  getDefaultIntervalType,
  getDefaultStageType,
  type DurationUnit,
  type StageType,
  type Workout,
  type WorkoutFormData,
  type WorkoutStage,
  type WorkoutType,
} from "@/types/workout";
import { describeWorkout, plain, type LibraryLabels } from "@/utils/workoutLibrary";

export type QuickShape = "steady" | "intervals";

const make = (type: StageType, value: number, unit: DurationUnit, zone?: number): WorkoutStage => ({
  id: generateStageId(),
  type,
  duration: { type: unit === "km" || unit === "m" ? "distance" : "time", value, unit },
  intensity: zone ? { type: "heartRateZone", value: zone } : { type: "none" },
});

export const quickWarmup = (sport: WorkoutType) =>
  sport === "swimming" ? make("warmup", 200, "m") : make("warmup", 10, "min");
export const quickCooldown = (sport: WorkoutType) =>
  sport === "swimming" ? make("cooldown", 200, "m") : make("cooldown", 10, "min");

/** Starting point of a quick workout, already valid: the coach only changes the numbers */
export const quickStages = (sport: WorkoutType, shape: QuickShape): WorkoutStage[] => {
  if (sport === "strength") return [];
  const swim = sport === "swimming";
  if (shape === "steady") {
    return [swim ? make("swim", 1500, "m") : make(getDefaultStageType(sport), sport === "cycling" ? 60 : 6, sport === "cycling" ? "min" : "km", 2)];
  }
  return [
    quickWarmup(sport),
    {
      id: generateStageId(),
      type: "repeat",
      duration: { type: "lapButton" },
      intensity: { type: "none" },
      repeatCount: 6,
      stages: swim
        ? [make("swim", 100, "m"), make("rest", 20, "sec")]
        : [make(getDefaultIntervalType(sport), 5, "min", 3), make("recovery", 3, "min", 2)],
    },
    quickCooldown(sport),
  ];
};

/** Changes one stage, wherever it is */
export const patchStage = (stages: WorkoutStage[], id: string, patch: Partial<WorkoutStage>): WorkoutStage[] =>
  stages.map((s) => (s.id === id ? { ...s, ...patch } : s.stages ? { ...s, stages: patchStage(s.stages, id, patch) } : s));

/** A copy that can be changed without touching the original */
export const copyStages = (stages: WorkoutStage[]): WorkoutStage[] =>
  stages.map((s) => ({ ...s, id: generateStageId(), ...(s.stages ? { stages: copyStages(s.stages) } : {}) }));

/** True when every stage has its number (a lap-button stage needs none) and every block repeats */
export const isComplete = (stages: WorkoutStage[]): boolean =>
  stages.length > 0 &&
  stages.every((s) =>
    s.type === "repeat"
      ? (s.repeatCount ?? 0) >= 1 && isComplete(s.stages ?? [])
      : s.duration.type === "lapButton" || (s.duration.value ?? 0) > 0
  );

/** "7 km Z2" or "6 × (5 min Z3 + 3 min Z2)": the main part, without warm-up and cool-down */
export const autoName = (type: WorkoutType, stages: WorkoutStage[], L: LibraryLabels, locale: string): string => {
  const main = stages.filter((s) => s.type !== "warmup" && s.type !== "cooldown");
  return describeWorkout({ type, stages: main.length ? main : stages } as Workout, L, locale);
};

// Copied from the exercise for display: they don't make a workout different
const IGNORED = new Set(["id", "exercise", "exerciseName", "exerciseVideoUrl", "exerciseGifUrl", "exerciseImageUrls", "exerciseThumbnailUrl", "exerciseMuscleGroups", "exerciseInstructions"]);

const content = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(content);
  if (value && typeof value === "object") {
    return Object.entries(value)
      .filter(([k, v]) => !IGNORED.has(k) && v !== undefined && v !== null && v !== "")
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([k, v]) => [k, content(v)]);
  }
  return value;
};

const nameKey = (name: string) => plain(name).replace(/\s+/g, " ").trim();

/** A library workout that already does this: same content whatever its name, or else the same name */
export const findSameWorkout = (library: Workout[], data: WorkoutFormData): Workout | undefined => {
  const sameSport = library.filter((w) => w.type === data.type);
  const key = (w: Pick<WorkoutFormData, "stages" | "exercises">) => JSON.stringify([content(w.stages ?? []), content(w.exercises ?? [])]);
  const empty = !data.stages?.length && !data.exercises?.length;
  const wanted = key(data);
  return (
    (empty ? undefined : sameSport.find((w) => key(w) === wanted)) ??
    (data.name.trim() ? sameSport.find((w) => nameKey(w.name) === nameKey(data.name)) : undefined)
  );
};

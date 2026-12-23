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
import { plain, REST, stageMeters, stageSeconds, stageSize, stageTarget, type NameLabels } from "@/utils/workoutLibrary";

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

/** How hard a stage is; only comparable between stages with the same kind of target */
const effort = ({ intensity: i }: WorkoutStage): { kind: string; level: number } | null => {
  const value = i?.min !== undefined && i.max !== undefined ? (i.min + i.max) / 2 : i?.value;
  if (!i || i.type === "none" || value === undefined) return null;
  // A pace is harder when the number is lower
  return { kind: i.type, level: /pace/i.test(i.type) ? -value : value };
};

const isEasier = (a: WorkoutStage, b: WorkoutStage) => {
  const [x, y] = [effort(a), effort(b)];
  return !!x && !!y && x.kind === y.kind && x.level < y.level;
};

/** Easy running around the intervals: not worth a place in the name unless it is most of the session */
const isPadding = (s: WorkoutStage) => stageSeconds(s) <= 30 * 60 && stageMeters(s) <= 5000;

/**
 * A name anyone understands, read from the stages: "Run 7 km · Z2",
 * "Bike 6 × 5 min Z3, 3 min easy", "Run 4 × 600 m at 5:00–5:15 /km, 2 min easy".
 * Warm-up and cool-down are left out.
 */
export const autoName = (type: WorkoutType, stages: WorkoutStage[], L: NameLabels, locale: string): string => {
  const size = (s: WorkoutStage) => stageSize(s, L, locale);
  const withTarget = (s: WorkoutStage) => {
    const target = stageTarget(s);
    return !target ? size(s) : /^(?:Z|RPE)/.test(target) ? `${size(s)} ${target}` : `${size(s)} ${L.at} ${target}`;
  };
  const block = (s: WorkoutStage, blocks: number) => {
    const inner = s.stages ?? [];
    const last = inner[inner.length - 1];
    const isRest = (x: WorkoutStage) => REST.includes(x.type) || inner.some((o) => isEasier(x, o) && !inner.some((e) => isEasier(e, x)));
    const hard = inner.filter((x) => !isRest(x));
    const work = hard.length ? hard : inner;
    const pause = blocks === 1 && hard.length && last && isRest(last) && last.duration.type !== "lapButton"
      ? `, ${size(last)} ${last.type === "rest" || type === "swimming" ? L.rest : L.easy}`
      : "";
    // Several paces or powers in a row are unreadable: then only the zones stay
    const text = work.map((x) => (work.length > 1 && !stageTarget(x).startsWith("Z") ? size(x) : withTarget(x))).join(" + ");
    return `${s.repeatCount ?? 1} × ${work.length > 1 ? `(${text})` : text}${pause}`;
  };

  const inside = stages.filter((s) => s.type !== "warmup" && s.type !== "cooldown");
  const main = inside.length ? inside : stages;
  if (!main.length) return "";
  if (main.length === 1 && main[0].type !== "repeat") {
    return `${L.sport(type)} ${[size(main[0]), stageTarget(main[0])].filter(Boolean).join(" · ")}`;
  }
  const blocks = main.filter((s) => s.type === "repeat").length;
  const hasBlock = blocks > 0;
  const parts = main.filter((s) => s.type === "repeat" || !hasBlock || !isPadding(s));
  return `${L.sport(type)} ${parts.map((s) => (s.type === "repeat" ? block(s, blocks) : hasBlock ? size(s) : withTarget(s))).join(" + ")}`;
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

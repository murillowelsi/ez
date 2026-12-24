import type { WorkoutExercise } from "@/types/exercise";
import { drillLabels, equipmentLabels, strokeLabels, type StageType, type Workout, type WorkoutType, type WorkoutStage } from "@/types/workout";
import { durationSeconds, formatClock, paceSeconds } from "@/utils/stageInput";
import { parseTimedReps } from "@/utils/timedReps";
import { ZONE_RULES, zoneLimits, type AthleteZones, type ZoneKind } from "@/utils/zones";

/**
 * One of our workouts as an Intervals.icu planned workout, which Intervals passes on to the
 * athlete's watch (Garmin, Coros, Suunto, Wahoo…).
 * Syntax: https://forum.intervals.icu/t/workout-builder-syntax-quick-guide/123701
 * ("m" is minutes there, metres are "mtr"; a blank line goes around every repeat).
 */
export interface IntervalsWorkout {
  type: (typeof SPORT)[WorkoutType];
  name: string;
  description: string;
  target: "AUTO" | "POWER" | "HR" | "PACE";
  /** Steps that arrive with less than the coach planned */
  lost: Lost[];
}

export interface Lost {
  stageId: string;
  /** noHrBase: Intervals has no beats per minute, only a share of the athlete's threshold */
  reason: "target" | "duration" | "noHrBase";
}

const SPORT = { running: "Run", cycling: "Ride", swimming: "Swim", strength: "WeightTraining" } as const;

interface Options {
  zones?: AthleteZones | null;
  /** Threshold heart rate on the athlete's Intervals account */
  lthr?: number;
}

const STEP: Record<Exclude<StageType, "repeat">, { cue: string; intensity: string }> = {
  warmup: { cue: "Warmup", intensity: "warmup" },
  run: { cue: "Run", intensity: "active" },
  bike: { cue: "Bike", intensity: "active" },
  swim: { cue: "Swim", intensity: "active" },
  interval: { cue: "Interval", intensity: "interval" },
  recovery: { cue: "Recovery", intensity: "recovery" },
  rest: { cue: "Rest", intensity: "rest" },
  cooldown: { cue: "Cooldown", intensity: "cooldown" },
};

/** 5400 → "1h30m", 90 → "1m30s" */
const timeText = (seconds: number): string => {
  const s = Math.round(seconds);
  const part = (n: number, unit: string) => (n ? `${n}${unit}` : "");
  return part(Math.floor(s / 3600), "h") + part(Math.floor((s % 3600) / 60), "m") + part(s % 60, "s");
};

/** A step that ends with the lap button still needs a length on Intervals; the watch ignores it */
const LAP = "10m";

const lengthText = ({ duration: d }: WorkoutStage): string | undefined => {
  if (typeof d.value !== "number" || d.value <= 0) return undefined;
  if (d.type === "time") return timeText(durationSeconds(d) ?? 0) || undefined;
  if (d.type !== "distance") return undefined;
  return d.unit === "m" ? `${d.value}mtr` : `${d.value}${d.unit === "mi" ? "mi" : "km"}`;
};

/** Both ends of a zone; the first and last have an open end, closed at something sensible */
const zoneEnds = (kind: ZoneKind, zones: AthleteZones | null | undefined, zone: number | undefined): [number, number] | undefined => {
  const limits = zoneLimits(kind, zones?.[kind]);
  if (!limits || !zone || zone > limits.length + 1) return undefined;
  const { pace } = ZONE_RULES[kind];
  const from = limits[zone - 2] ?? Math.round(limits[0] * (pace ? 1.25 : 0.8));
  const to = limits[zone - 1] ?? Math.round(limits[limits.length - 1] * (pace ? 0.85 : 1.15));
  return [from, to];
};

type Target = { text: string; kind: "POWER" | "HR" | "PACE" };

const targetOf = (stage: WorkoutStage, sport: WorkoutType, { zones, lthr }: Options): Target | Lost["reason"] | undefined => {
  const { type, value, min, max } = stage.intensity ?? { type: "none" };
  // Perceived effort has no target on a watch: it goes in the name of the step
  if (type === "none" || type === "effortBased") return undefined;

  const ends: [number, number] | undefined =
    min !== undefined && max !== undefined ? [min, max] : (min ?? max) !== undefined ? [(min ?? max)!, (min ?? max)!] : undefined;
  const join = (a: string, b: string) => (a === b ? a : `${a}-${b}`);
  const isSwim = sport === "swimming";
  const pace = ([a, b]: [number, number]): Target => ({
    kind: "PACE",
    // Slowest first, as Intervals writes it
    text: `${join(formatClock(Math.max(a, b)), formatClock(Math.min(a, b)))}/${isSwim ? "100m" : "km"} Pace`,
  });
  const watts = ([a, b]: [number, number]): Target => ({ kind: "POWER", text: `${join(String(a), String(b))}w` });
  const heart = ([a, b]: [number, number]): Target | "noHrBase" =>
    lthr ? { kind: "HR", text: `${join(String(Math.round((a / lthr) * 100)), String(Math.round((b / lthr) * 100)))}% LTHR` } : "noHrBase";

  if ((type === "pace" || type === "targetPace" || type === "cssBasedPace") && ends) return pace([paceSeconds(ends[0]), paceSeconds(ends[1])]);
  if (type === "customPower" && ends) return watts(ends);
  if (type === "customHeartRate" && ends) return heart(ends);
  // Zones go out as the athlete's own numbers: the zones on their Intervals account may be others
  if (type === "paceZone" && sport !== "cycling") {
    const range = zoneEnds(isSwim ? "swimPace" : "runPace", zones, value);
    return range ? pace(range) : "target";
  }
  if (type === "powerZone" && sport === "cycling") {
    const range = zoneEnds("power", zones, value);
    return range ? watts(range) : "target";
  }
  if (type === "heartRateZone") {
    const range = zoneEnds("hr", zones, value);
    return range ? heart(range) : "target";
  }
  return "target";
};

/** "Swim Butterfly Kick Fins RPE 6": what the watch can only show as text */
const cueOf = (stage: WorkoutStage): string => {
  const { cue } = STEP[stage.type as Exclude<StageType, "repeat">];
  const { strokeType, drillType, equipment, intensity } = stage;
  return [
    cue,
    strokeType && strokeType !== "freestyle" && strokeLabels[strokeType],
    drillType && drillType !== "none" && drillLabels[drillType],
    equipment && equipment !== "none" && equipmentLabels[equipment],
    intensity?.type === "effortBased" && intensity.value && `RPE ${intensity.value}`,
  ]
    .filter(Boolean)
    .join(" ");
};

/** One exercise as its sets: the athlete ends each set with the lap button, and the rest counts down */
const exerciseBlock = (we: WorkoutExercise): string[] => {
  const reps = (we.reps || "10").trim();
  const hold = we.duration || parseTimedReps(reps);
  const load = we.weight?.trim();
  const name = we.exerciseName ?? we.exercise?.name ?? "Exercise";
  const cue = [name, !hold && (/[a-z]/i.test(reps) ? reps : `${reps} reps`), load && (/^[\d.,]+$/.test(load) ? `${load} kg` : load)].filter(Boolean).join(" ");
  return [
    `${we.sets}x`,
    `- ${cue} ${hold ? timeText(hold) : "1m press lap"} intensity=active`,
    ...(we.restSeconds > 0 ? [`- Rest ${timeText(we.restSeconds)} intensity=rest`] : []),
  ];
};

export function toIntervalsWorkout(workout: Pick<Workout, "name" | "type" | "stages" | "exercises">, options: Options = {}): IntervalsWorkout {
  const lost: Lost[] = [];
  const kinds = new Set<Target["kind"]>();

  const step = (stage: WorkoutStage): string => {
    const { intensity } = STEP[stage.type as Exclude<StageType, "repeat">];
    const length = lengthText(stage);
    if (!length && stage.duration.type !== "lapButton") lost.push({ stageId: stage.id, reason: "duration" });
    const target = targetOf(stage, workout.type, options);
    if (typeof target === "string") lost.push({ stageId: stage.id, reason: target });
    else if (target) kinds.add(target.kind);
    return ["-", cueOf(stage), length ?? LAP, typeof target === "object" && target.text, !length && "press lap", `intensity=${intensity}`]
      .filter(Boolean)
      .join(" ");
  };

  const blocks: string[][] = [];
  const add = (stages: WorkoutStage[]) => {
    let open: string[] | undefined;
    for (const stage of stages) {
      if (stage.type !== "repeat") {
        if (!open) blocks.push((open = []));
        open.push(step(stage));
        continue;
      }
      open = undefined;
      const inner = stage.stages ?? [];
      const count = stage.repeatCount ?? 1;
      if (!inner.length) continue;
      // Intervals has no repeat inside a repeat: the outer one is written out
      if (inner.some((s) => s.type === "repeat")) for (let i = 0; i < count; i++) add(inner);
      else blocks.push([`${count}x`, ...inner.map(step)]);
    }
  };
  if (workout.type === "strength") {
    const exercises = [...(workout.exercises ?? [])].sort((a, b) => a.order - b.order);
    blocks.push(...exercises.map(exerciseBlock));
  } else add(workout.stages ?? []);

  return {
    type: SPORT[workout.type],
    name: workout.name,
    description: blocks.map((b) => b.join("\n")).join("\n\n"),
    target: kinds.size === 1 ? [...kinds][0] : "AUTO",
    // A repeat that was written out would report the same step again
    lost: lost.filter((l, i) => lost.findIndex((o) => o.stageId === l.stageId && o.reason === l.reason) === i),
  };
}

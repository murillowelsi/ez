import { workoutExerciseTitle } from "@/data/openReps";
import type { Workout, WorkoutStage, WorkoutType } from "@/types/workout";

/** Words the summary needs in the coach's language */
export interface LibraryLabels {
  stage: (type: WorkoutStage["type"]) => string;
  /** Several unnamed laps: "until lap button" */
  lap: string;
}

/** The words of an automatic name: "Run 6 × 5 min at 5:30–5:45 /km, 2 min easy" */
export interface NameLabels extends LibraryLabels {
  sport: (type: WorkoutType) => string;
  at: string;
  easy: string;
  rest: string;
}

export const REST: WorkoutStage["type"][] = ["warmup", "cooldown", "recovery", "rest"];

/** "1 h 15 min", "1 min 30 s": the same in every language */
export const formatSpan = (sec: number): string => {
  const total = Math.round(sec);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return [h && `${h} h`, m && `${m} min`, s && `${s} s`].filter(Boolean).join(" ") || "0 min";
};

export const stageSeconds = ({ duration: d }: WorkoutStage) =>
  d?.type === "time" && typeof d.value === "number" ? (d.unit === "sec" ? d.value : d.value * 60) : 0;

export const stageMeters = ({ duration: d }: WorkoutStage) => {
  if (d?.type !== "distance" || typeof d.value !== "number") return 0;
  return d.unit === "m" ? d.value : d.unit === "mi" ? d.value * 1609.34 : d.value * 1000;
};

const formatMeters = (m: number, locale: string) =>
  m >= 1000
    ? `${(m / 1000).toLocaleString(locale, { maximumFractionDigits: 2 })} km`
    : `${Math.round(m)} m`;

/** Stored paces are minutes.seconds: 4.3 is 4:30 */
const pace = (v: number) => {
  const min = Math.floor(v);
  return `${min}:${String(Math.round((v - min) * 100)).padStart(2, "0")}`;
};

/** "Z2", "RPE 7", "4:30–4:45 /km"; empty without a target */
export const stageTarget = ({ intensity: i }: WorkoutStage): string => {
  if (!i || i.type === "none") return "";
  if (i.type === "heartRateZone" || i.type === "powerZone") return i.value !== undefined ? `Z${i.value}` : "";
  if (i.type === "paceZone") return i.value !== undefined ? `Z${i.value} pace` : "";
  if (i.type === "effortBased") return i.value !== undefined ? `RPE ${i.value}` : "";
  const isPace = i.type === "pace" || i.type === "targetPace" || i.type === "cssBasedPace";
  const show = (v: number) => (isPace ? pace(v) : String(v));
  const unit = (i.unit || (isPace ? "min/km" : "")).replace("min/", "/");
  const value = i.min !== undefined && i.max !== undefined ? `${show(i.min)}–${show(i.max)}` : i.value !== undefined ? show(i.value) : "";
  return value && `${value} ${unit}`.trim();
};

/** "5 min", "800 m" or "until lap button" */
export const stageSize = (s: WorkoutStage, L: LibraryLabels, locale: string): string => {
  if (stageSeconds(s)) return formatSpan(stageSeconds(s));
  if (stageMeters(s)) return formatMeters(stageMeters(s), locale);
  return typeof s.duration?.value === "number" ? `${s.duration.value} ${s.duration.unit ?? ""}`.trim() : L.lap;
};

const describeStage = (s: WorkoutStage, L: LibraryLabels, locale: string): string => {
  if (s.type === "repeat") {
    const inner = (s.stages ?? []).map((x) => describeStage(x, L, locale)).join(" + ");
    return `${s.repeatCount ?? 1} × ${(s.stages?.length ?? 0) > 1 ? `(${inner})` : inner}`;
  }
  const size = stageSize(s, L, locale);
  const goal = stageTarget(s);
  // The easy parts are named unless their target already tells them apart
  const name = s.type === "warmup" || s.type === "cooldown" || (REST.includes(s.type) && !goal) ? L.stage(s.type).toLowerCase() : "";
  return [size, name, goal].filter(Boolean).join(" ");
};

/** What the athlete does, in one line, read from the stages: "15 min warmup · 5 × (800 m + 1 min 30 s recovery)" */
export const describeWorkout = (w: Workout, L: LibraryLabels, locale = "en"): string =>
  w.type === "strength"
    ? (w.exercises ?? []).map((e) => workoutExerciseTitle(e)).filter(Boolean).join(" · ")
    : (w.stages ?? []).map((s) => describeStage(s, L, locale)).join(" · ");

const DEFAULT_NAME = /^(?:(?:running|cycling|swimming|strength)\s+workout|treino de (?:corrida|ciclismo|natação|força))\s*/i;

// "Run 6 km · Z2": the sport of an automatic name, which the icon already says
const AUTO_SPORT = /^(?:run|bike|swim|corrida|natação)\s+(?=\d)/i;

const shorten = (text: string) =>
  text
    .replace(/(\d)\s*(?:hours?|horas?)\b/gi, "$1 h")
    .replace(/(\d)\s*(?:minutes?|minutos?|mins)\b/gi, "$1 min")
    .replace(/(\d)\s*(?:seconds?|segundos?|secs?)\b/gi, "$1 s")
    .replace(/(\d)\s*(?:meters?|metres?|metros?)\b/gi, "$1 m")
    .replace(/\s+x\s*(?=\d)/gi, "\u00a0×\u00a0");

/** "75 min" as "1 h 15 min", to compare a typed name with the summary */
export const spanUnits = (text: string) =>
  text.replace(/(\d+) min\b/g, (all, min) => (Number(min) >= 60 ? formatSpan(Number(min) * 60) : all));

/**
 * The name as the list shows it. "Running Workout (7 km Z2)" repeats what the icon says,
 * so only "7 km Z2" is left; a bare "Running Workout" shows its content instead.
 * The saved name never changes.
 */
export const libraryTitle = (w: Workout, summary: string): string => {
  const rest = w.name.replace(DEFAULT_NAME, "").replace(AUTO_SPORT, "").trim();
  if (rest === w.name.trim()) return shorten(w.name);
  if (!rest) return (w.type !== "strength" && summary) || w.name;
  const inside = /^\(([^()]*)\)$/.exec(rest);
  return shorten(inside ? inside[1].trim() || w.name : rest.replace(/^[-–:·]\s*/, ""));
};

/**
 * A name in two parts, to read a wall of them: what is done, and how. "10 km · 6:00–6:30 /km" is
 * "10 km" and "6:00–6:30 /km"; "4 × 5 min at 5:45–6:00 /km, 2 min easy" is "4 × 5 min" and
 * "5:45–6:00 /km · 2 min easy". A name of another form stays whole.
 */
export const splitTitle = (title: string): { size: string; how: string } => {
  const whole = { size: title, how: "" };
  if (!/^\d/.test(title)) return whole;
  const steady = /^([^·,(]+?)\s*·\s*(.+)$/.exec(title) ?? /^([\d.,–\s]+(?:km|m|min|h|s)(?:\s\d+\smin)?)\s+(Z\d[^+]*|\(.+\)|\p{L}{3}[\p{L}\s]*)$/iu.exec(title);
  if (steady) return { size: steady[1], how: steady[2].replace(/^\((.+)\)$/, "$1") };
  const sets = /^(\d+\s×\s[^,(+]+?)(?:\s(?:at|a)\s([^,]+))?(?:,\s(.+))?$/.exec(title);
  return sets && (sets[2] || sets[3]) ? { size: sets[1], how: [sets[2], sets[3]].filter(Boolean).join(" · ") } : whole;
};

// Rough speeds, only used to draw and sort: seconds per km
const SEC_PER_KM: Record<WorkoutType, number> = { running: 360, cycling: 120, swimming: 1200, strength: 0 };

const roughSeconds = (s: WorkoutStage, type: WorkoutType) =>
  stageSeconds(s) || (stageMeters(s) / 1000) * SEC_PER_KM[type] || 120;

export interface ProfileBar {
  /** Share of the width */
  weight: number;
  /** 1 (easy) to 5 (all out) */
  level: number;
}

const flatten = (stages: WorkoutStage[]): WorkoutStage[] =>
  stages.flatMap((s) =>
    s.type === "repeat" ? Array.from({ length: Math.min(s.repeatCount ?? 1, 40) }, () => flatten(s.stages ?? [])).flat() : [s]
  );

/** The workout as bars: how long and how hard each part is */
export const workoutProfile = (w: Workout): ProfileBar[] =>
  w.type === "strength"
    ? []
    : flatten(w.stages ?? []).map((s) => {
        const i = s.intensity;
        const zone = (i?.type === "heartRateZone" || i?.type === "powerZone" || i?.type === "paceZone") && i.value ? i.value : undefined;
        const effort = i?.type === "effortBased" && i.value ? Math.ceil(i.value / 2) : undefined;
        const level = zone ?? effort ?? (REST.includes(s.type) ? 1 : s.type === "interval" ? 4 : 2);
        return { weight: roughSeconds(s, w.type), level: Math.min(5, Math.max(1, Math.round(level))) };
      });

/** "7 km" or "1 h 15 min"; empty when the stages mix both or end on the lap button, as any total would be a guess */
export const workoutTotal = (w: Workout, locale = "en"): string => {
  const parts = flatten(w.stages ?? []);
  if (w.type === "strength" || !parts.length) return "";
  if (parts.every((s) => stageSeconds(s) > 0)) return formatSpan(parts.reduce((sum, s) => sum + stageSeconds(s), 0));
  if (parts.every((s) => stageMeters(s) > 0)) return formatMeters(parts.reduce((sum, s) => sum + stageMeters(s), 0), locale);
  return "";
};

/** Same key order and no ids, so two workouts with the same content give the same text */
const canonical = (value: unknown): unknown => {
  if (Array.isArray(value)) return value.map(canonical);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value)
        .filter(([k, v]) => k !== "id" && v !== undefined && v !== null && v !== "")
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([k, v]) => [k, canonical(v)])
    );
  }
  return value;
};

const sameKey = (w: Workout, title: string) =>
  JSON.stringify([w.type, title.toLowerCase(), canonical(w.stages ?? []), canonical(w.exercises ?? []), (w.notes ?? "").trim()]);

export interface LibraryItem {
  workout: Workout;
  title: string;
  summary: string;
  total: string;
  profile: ProfileBar[];
  /** Other workouts with the same title and the same content */
  copies: Workout[];
}

export type LibraryKind = "steady" | "intervals" | "strength";

export interface LibrarySection {
  key: string;
  type: WorkoutType;
  kind: LibraryKind;
  items: LibraryItem[];
}

/** One item per different workout, in the order given; identical ones are kept under the first */
export const libraryItems = (workouts: Workout[], L: LibraryLabels, locale = "en"): LibraryItem[] => {
  const byKey = new Map<string, LibraryItem>();
  for (const workout of workouts) {
    const summary = describeWorkout(workout, L, locale);
    const title = libraryTitle(workout, summary);
    const key = sameKey(workout, title);
    const first = byKey.get(key);
    if (first) first.copies.push(workout);
    else byKey.set(key, { workout, title, summary, total: workoutTotal(workout, locale), profile: workoutProfile(workout), copies: [] });
  }
  return [...byKey.values()];
};

const ORDER: WorkoutType[] = ["running", "cycling", "swimming", "strength"];

const kindOf = (w: Workout): LibraryKind =>
  w.type === "strength" ? "strength" : (w.stages ?? []).some((s) => s.type === "repeat") ? "intervals" : "steady";

/** Sport by sport, steady before intervals, short to long: 6 km, 7 km and 8 km end up side by side */
export const librarySections = (items: LibraryItem[]): LibrarySection[] => {
  const size = (i: LibraryItem) => i.profile.reduce((sum, b) => sum + b.weight, 0);
  return ORDER.flatMap((type) =>
    (["steady", "intervals", "strength"] as LibraryKind[]).map((kind) => ({
      key: `${type}-${kind}`,
      type,
      kind,
      items: items
        .filter((i) => i.workout.type === type && kindOf(i.workout) === kind)
        .sort((a, b) => size(a) - size(b) || a.title.localeCompare(b.title, undefined, { numeric: true })),
    }))
  ).filter((s) => s.items.length > 0);
};

/** Lower case, no accents */
export const plain = (text: string) => text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();

/** Every word typed must be in the name, the content or the notes; accents and case don't matter */
export const matchesSearch = (item: LibraryItem, query: string): boolean => {
  const haystack = plain([item.workout.name, item.title, item.summary, item.workout.notes ?? ""].join(" "));
  return plain(query).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
};

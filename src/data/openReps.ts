import { getYouTubeVideoId, type Exercise, type WorkoutExercise } from "@/types/exercise";
import { openRepsInstructions } from "./openRepsInstructions";

/**
 * Exercise animations by OpenReps (https://github.com/murillowelsi/openreps).
 * Murillo owns them, so the app shows no credit.
 *
 * The files are our own copies in `public/images/openreps`: `<id>.webp` is the
 * loop, `<id>-still.webp` its first frame.
 *
 * An animation stands in for a *specific* third-party video, each pair checked by
 * hand. Videos recorded by Edgar aren't listed, so they keep playing, and so does
 * any video a coach picks later: a new link simply isn't in the list.
 */
const BY_YOUTUBE_ID: Record<string, string> = {
  // Edgar's library
  ZaDlbm8E8Tg: "dumbbell-bench-press",
  "6tW4LUaOxlE": "incline-dumbbell-press",
  LXkCrxn3caQ: "triceps-pushdown",
  pvIjsG5Svck: "plank",
  DJQGX2J4IVw: "russian-twist",
  BRVDS6HVR9Q: "hammer-curl",
  JGeRYIZdojU: "lat-pulldown",
  pOmbQuGeHf8: "side-lateral-raise",
  qCR9bN3G1t4: "leg-press",
  tQNktxPkSeE: "bodyweight-walking-lunge",
  xEDnlOxeJH4: "bird-dog",
  wTqlJ0aoJlM: "dumbbell-renegade-row",
  yW8KZFuzijI: "copenhagen-plank",
  KxE3LRlYods: "side-to-side-push-up",
  e9i6Xuj4UsE: "single-leg-balance",
  mzTQGYGI0Ng: "ankle-circles",
  nqcUr1KhXXA: "ankle-plantar-flexion",
  "3d2S7a3D9YY": "toe-walk",
  "-bJIpOq-LWk": "barbell-squat",
  PCQCwP1Xy0g: "cable-wood-chop",
  N_s9em1xTqU: "side-plank",
  larQGD02ndE: "bench-dips",
  "6DeLZ6cbgWQ": "dumbbell-curl",
  s1vf8LEPpDA: "dumbbell-curl",
  "6gvmcqr226U": "bent-over-dumbbell-row",
  l83R5PblSMA: "bodyweight-squat",
  "e2-sbbit3TI": "crunches",
  gCESNsDsbqk: "goblet-squat",
  "ugPIPY7j-GM": "front-dumbbell-raise",
  Did01dFR3Lk: "standing-dumbbell-press",
  o4GKiEoYClI: "dead-bug",
  _leI4qFfPVw: "glute-bridge",
  Fmjj7wFJWRE: "split-squat",
  // The predefined exercises (exercisesService)
  IODxDxX7oi4: "push-ups",
  VmB1G1K7v94: "dumbbell-bench-press",
  "8iPEnn-ltC8": "incline-dumbbell-press",
  Iwe6AmxVf7o: "cable-crossover",
  eGo4IYlbE5g: "pullups",
  FWJR5Ve8bnQ: "bent-over-barbell-row",
  CAwf7n6Luuc: "lat-pulldown",
  pYcpY20QaE8: "one-arm-dumbbell-row",
  "2yjwXTZQDDI": "standing-military-press",
  "3VcKaXpzqRo": "side-lateral-raise",
  "rep-qVOkqgk": "face-pull",
  ultWZbUMPL8: "barbell-squat",
  "7j-2w4-P14I": "romanian-deadlift",
  IZxyjW7MPJQ: "leg-press",
  L8fvypPrzzs: "bodyweight-walking-lunge",
  gwLzBJYoWlI: "standing-calf-raise",
  kwG2ipFRgfo: "barbell-curl",
  zC3nLlEvin4: "hammer-curl",
  "2-LAMcpzODU": "triceps-pushdown",
  d_KZxkY_0cM: "ez-bar-skullcrusher",
  ASdvN_XEl_c: "plank",
  wkD8rjkodUI: "russian-twist",
  hdng3Nm1x_E: "hanging-leg-raise",
  pAplQXk3dkU: "cable-wood-chop",
  op9kVnSso6Q: "barbell-deadlift",
  YSxHifyI6s8: "two-hand-kettlebell-swing",
  dZgVxmf6jkA: "burpee",
  nmwgirgXLYM: "mountain-climber",
};

/** Library exercises that never had a video */
const BY_EXERCISE_ID: Record<string, string> = {
  QRHHIqdXcjdQDyHuMpuA: "incline-treadmill-walk",
};

/** free-exercise-db ids: catalog, exercises imported from it and suggested workouts */
const BY_CATALOG_ID: Record<string, string> = {
  Pushups: "push-ups",
  Plank: "plank",
  Dumbbell_Bench_Press: "dumbbell-bench-press",
  "One-Arm_Dumbbell_Row": "one-arm-dumbbell-row",
  Leg_Press: "leg-press",
  Standing_Calf_Raises: "standing-calf-raise",
  "Wide-Grip_Lat_Pulldown": "lat-pulldown",
  Triceps_Pushdown: "triceps-pushdown",
  Barbell_Squat: "barbell-squat",
  Barbell_Deadlift: "barbell-deadlift",
  Bent_Over_Barbell_Row: "bent-over-barbell-row",
  Barbell_Curl: "barbell-curl",
  Standing_Military_Press: "standing-military-press",
  Hammer_Curls: "hammer-curl",
  Side_Lateral_Raise: "side-lateral-raise",
  Incline_Dumbbell_Press: "incline-dumbbell-press",
  Pullups: "pullups",
  "EZ-Bar_Skullcrusher": "ez-bar-skullcrusher",
  Cable_Crossover: "cable-crossover",
  Romanian_Deadlift: "romanian-deadlift",
  Face_Pull: "face-pull",
  Hanging_Leg_Raise: "hanging-leg-raise",
  Russian_Twist: "russian-twist",
  Standing_Cable_Wood_Chop: "cable-wood-chop",
  Burpees: "burpee",
  Mountain_Climbers: "mountain-climber",
  Bodyweight_Walking_Lunge: "bodyweight-walking-lunge",
  "Barbell_Bench_Press_-_Medium_Grip": "barbell-bench-press",
  Barbell_Hip_Thrust: "barbell-hip-thrust",
  Barbell_Shrug: "barbell-shrug",
  "Stiff-Legged_Barbell_Deadlift": "barbell-stiff-leg-deadlift",
  Bench_Dips: "bench-dips",
  "Bent_Over_Two-Dumbbell_Row_With_Palms_In": "bent-over-dumbbell-row",
  Bodyweight_Squat: "bodyweight-squat",
  "Chin-Up": "chin-up",
  "Close-Grip_Barbell_Bench_Press": "close-grip-bench-press",
  Crunches: "crunches",
  Dead_Bug: "dead-bug",
  Standing_Dumbbell_Calf_Raise: "dumbbell-calf-raise",
  Dumbbell_Bicep_Curl: "dumbbell-curl",
  Dumbbell_Flyes: "dumbbell-flyes",
  Dumbbell_Lunges: "dumbbell-lunge",
  Dumbbell_Shoulder_Press: "dumbbell-shoulder-press",
  Dumbbell_Shrug: "dumbbell-shrug",
  Dumbbell_Squat: "dumbbell-squat",
  Dumbbell_Step_Ups: "dumbbell-step-up",
  "EZ-Bar_Curl": "ez-bar-curl",
  "Front_Two-Dumbbell_Raise": "front-dumbbell-raise",
  Butt_Lift_Bridge: "glute-bridge",
  Goblet_Squat: "goblet-squat",
  Stiff_Leg_Barbell_Good_Morning: "good-morning",
  "Barbell_Incline_Bench_Press_-_Medium_Grip": "incline-barbell-bench-press",
  Incline_Dumbbell_Curl: "incline-dumbbell-curl",
  Incline_Dumbbell_Flyes: "incline-dumbbell-flyes",
  Leg_Extensions: "leg-extensions",
  Lying_Leg_Curls: "lying-leg-curl",
  Preacher_Curl: "preacher-curl",
  Reverse_Flyes: "reverse-flyes",
  Seated_Cable_Rows: "seated-cable-row",
  Seated_Side_Lateral_Raise: "seated-side-lateral-raise",
  Side_Bridge: "side-plank",
  Single_Leg_Glute_Bridge: "single-leg-glute-bridge",
  Split_Squat_with_Dumbbells: "split-squat",
  Standing_Dumbbell_Press: "standing-dumbbell-press",
  Standing_Dumbbell_Triceps_Extension: "standing-dumbbell-triceps-extension",
  "Stiff-Legged_Dumbbell_Deadlift": "stiff-legged-deadlift",
  Superman: "superman",
  Tricep_Dumbbell_Kickback: "tricep-dumbbell-kickback",
  Upright_Barbell_Row: "upright-barbell-row",
};

/** Every animation in use, for the test that checks the files are there */
export const openRepsIds = [
  ...new Set([BY_YOUTUBE_ID, BY_EXERCISE_ID, BY_CATALOG_ID].flatMap((map) => Object.values(map))),
];

const lookup = (map: Record<string, string>, key: string) => (Object.prototype.hasOwnProperty.call(map, key) ? map[key] : null);

/** The animation that shows this exercise, or null to keep the media it has */
export const openRepsFor = ({
  videoUrl,
  exerciseId = "",
  exerciseDbId = "",
}: {
  videoUrl?: string | null;
  exerciseId?: string;
  exerciseDbId?: string;
}): string | null => {
  // A video outside the list was chosen by the coach: it always wins
  if (videoUrl) return lookup(BY_YOUTUBE_ID, getYouTubeVideoId(videoUrl) ?? "");
  const catalogId = /^fed:(.+)$/.exec(exerciseDbId)?.[1] ?? /^suggested-(.+)$/.exec(exerciseId)?.[1] ?? "";
  return lookup(BY_CATALOG_ID, catalogId) ?? lookup(BY_EXERCISE_ID, exerciseId);
};

export const openRepsLoop = (id: string) => `/images/openreps/${id}.webp`;
export const openRepsStill = (id: string) => `/images/openreps/${id}-still.webp`;

/** "1. …\n2. …", or undefined when the exercise has no animation */
export const openRepsSteps = (id: string | null, language: string): string | undefined =>
  (id ? openRepsInstructions[id]?.[language === "pt" ? "pt" : "en"] : undefined)
    ?.map((step, i) => `${i + 1}. ${step}`)
    .join("\n");

/**
 * How to do an exercise, in the reader's language where we have it. What a coach
 * wrote always wins; a catalog import nobody edited only holds the English original.
 */
export const exerciseInstructions = (
  animation: string | null,
  language: string,
  own: string | undefined,
  exercise?: Pick<Exercise, "exerciseDbId" | "createdAt" | "updatedAt">
): string | undefined => {
  const steps = openRepsSteps(animation, language);
  const untouchedImport =
    !!exercise?.exerciseDbId?.startsWith("fed:") && exercise.createdAt.getTime() === exercise.updatedAt.getTime();
  return steps && (untouchedImport || !own?.trim()) ? steps : own;
};

const currentLanguage = () => {
  try {
    return localStorage.getItem("preferredLanguage") ?? "en";
  } catch {
    return "en";
  }
};

/** OpenReps' name in the reader's language: with an animation it replaces the stored one */
export const openRepsName = (id: string | null, language = currentLanguage()): string | undefined =>
  id ? openRepsInstructions[id]?.name[language === "pt" ? "pt" : "en"] : undefined;

/** The name to show for a library exercise */
export const exerciseTitle = (exercise: Exercise, language?: string): string =>
  openRepsName(openRepsFor({ ...exercise, exerciseId: exercise.id }), language) ?? exercise.name;

/** The name to show for an exercise in a workout; `exercise` is its library entry, when loaded */
export const workoutExerciseTitle = (item: WorkoutExercise, exercise = item.exercise, language?: string): string =>
  openRepsName(
    openRepsFor({
      videoUrl: exercise?.videoUrl || item.exerciseVideoUrl,
      exerciseId: item.exerciseId,
      exerciseDbId: exercise?.exerciseDbId,
    }),
    language
  ) ??
  (exercise?.name || item.exerciseName || "");

/** Every name an exercise can be searched by */
export const exerciseSearchNames = (exercise: Exercise): string[] => {
  const names = openRepsInstructions[openRepsFor({ ...exercise, exerciseId: exercise.id }) ?? ""]?.name;
  return names ? [exercise.name, names.en, names.pt] : [exercise.name];
};

/** The name to show for one exercise of a finished session */
export const nameInWorkout = (workout: { exercises?: WorkoutExercise[] }, exerciseId: string): string => {
  const item = workout.exercises?.find((we) => we.exerciseId === exerciseId);
  return item ? workoutExerciseTitle(item) : "";
};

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
  J9zXkxUAfUA: "superman",
  "5WxMW-Fu5KU": "stiff-legged-deadlift",
  xAL7lHwj30E: "stiff-legged-deadlift",
  XY8KzdDcMFg: "reverse-crunch",
  FK4rHfWKEac: "dumbbell-pullover",
  eGjt4lk6g34: "butterfly",
  MWi5nJgFh6o: "rope-pushdown",
  "7iw2gLZKZ0w": "box-squat",
  CjAVezAggkI: "thigh-adductor",
  MAbThtU8Sis: "seated-leg-curl",
  "1BDGIcMTSXc": "lying-dumbbell-triceps-extension",
  "2cdIRe5tcqI": "push-ups-close-grip",
  s7i94Okznns: "bodyweight-squat",
  "8q9LVgN2RD4": "dumbbell-step-up",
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

/** Library exercises that never had a video, only a GIF from the old catalog */
const BY_EXERCISE_ID: Record<string, string> = {
  QRHHIqdXcjdQDyHuMpuA: "incline-treadmill-walk",
  "2az9hEWs4r3CZHcZHJhH": "thigh-abductor",
  CSqA9Qecp1Ea5UlVQn6W: "seated-cable-row",
  Jl5sZZDnYranL32yoqBr: "underhand-cable-pulldown",
  dx0UMWQODpLN1w7oYYMZ: "stiff-legged-deadlift",
  vxLDHHHtOQYQrUv5dq0h: "reverse-crunch",
  tMI3qbaDlHmqgzzfQXRp: "box-squat",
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
  Dumbbell_Side_Bend: "dumbbell-side-bend",
  "Triceps_Pushdown_-_Rope_Attachment": "rope-pushdown",
  "Straight-Arm_Pulldown": "straight-arm-pulldown",
  Standing_Biceps_Cable_Curl: "cable-curl",
  Underhand_Cable_Pulldowns: "underhand-cable-pulldown",
  Butterfly: "butterfly",
  Seated_Leg_Curl: "seated-leg-curl",
  Seated_Calf_Raise: "seated-calf-raise",
  Thigh_Abductor: "thigh-abductor",
  Thigh_Adductor: "thigh-adductor",
  Reverse_Crunch: "reverse-crunch",
  Front_Barbell_Squat: "front-barbell-squat",
  Sumo_Deadlift: "sumo-deadlift",
  Barbell_Lunge: "barbell-lunge",
  Plie_Dumbbell_Squat: "plie-dumbbell-squat",
  Standing_Barbell_Calf_Raise: "standing-barbell-calf-raise",
  Barbell_Glute_Bridge: "barbell-glute-bridge",
  Seated_Dumbbell_Curl: "seated-dumbbell-curl",
  Incline_Hammer_Curls: "incline-hammer-curls",
  Dumbbell_Alternate_Bicep_Curl: "alternate-dumbbell-curl",
  Reverse_Barbell_Curl: "reverse-barbell-curl",
  "Close-Grip_Standing_Barbell_Curl": "close-grip-barbell-curl",
  "Wide-Grip_Standing_Barbell_Curl": "wide-grip-barbell-curl",
  Standing_Dumbbell_Upright_Row: "dumbbell-upright-row",
  Dumbbell_Scaption: "dumbbell-scaption",
  Dumbbell_Bench_Press_with_Neutral_Grip: "dumbbell-bench-press-neutral-grip",
  "Straight-Arm_Dumbbell_Pullover": "dumbbell-pullover",
  "Reverse_Grip_Bent-Over_Rows": "reverse-grip-bent-over-row",
  Reverse_Grip_Triceps_Pushdown: "reverse-grip-triceps-pushdown",
  Triceps_Overhead_Extension_with_Rope: "rope-overhead-triceps-extension",
  "V-Bar_Pulldown": "v-bar-pulldown",
  "Dips_-_Triceps_Version": "dips",
  "Sit-Up": "sit-up",
  "Push-Up_Wide": "push-ups-wide",
  "Push-Ups_-_Close_Triceps_Position": "push-ups-close-grip",
  "Push-Ups_With_Feet_Elevated": "push-ups-feet-elevated",
  "Incline_Push-Up": "incline-push-up",
  Smith_Machine_Squat: "smith-machine-squat",
  Smith_Machine_Bench_Press: "smith-machine-bench-press",
  Smith_Machine_Overhead_Shoulder_Press: "smith-machine-shoulder-press",
  Hack_Squat: "hack-squat",
  Machine_Bench_Press: "machine-chest-press",
  Machine_Shoulder_Military_Press: "machine-shoulder-press",
  Arnold_Dumbbell_Press: "arnold-press",
  Decline_Barbell_Bench_Press: "decline-barbell-bench-press",
  "T-Bar_Row_with_Handle": "t-bar-row",
  Hyperextensions_Back_Extensions: "hyperextension",
  Cable_Crunch: "cable-crunch",
  "Cable_Hammer_Curls_-_Rope_Attachment": "cable-hammer-curl",
  "Close-Grip_EZ_Bar_Curl": "close-grip-ez-bar-curl",
  Drag_Curl: "drag-curl",
  Barbell_Shrug_Behind_The_Back: "behind-the-back-barbell-shrug",
  Wide_Stance_Barbell_Squat: "wide-stance-barbell-squat",
  Box_Squat: "box-squat",
  Seated_Barbell_Military_Press: "seated-barbell-military-press",
  Standing_Barbell_Press_Behind_Neck: "behind-the-neck-press",
  Floor_Press: "barbell-floor-press",
  Standing_Overhead_Barbell_Triceps_Extension: "standing-barbell-triceps-extension",
  Dumbbell_Floor_Press: "dumbbell-floor-press",
  Alternate_Hammer_Curl: "alternate-hammer-curl",
  Cross_Body_Hammer_Curl: "cross-body-hammer-curl",
  Standing_Dumbbell_Reverse_Curl: "dumbbell-reverse-curl",
  Front_Dumbbell_Raise: "alternate-dumbbell-front-raise",
  "Seated_Bent-Over_Rear_Delt_Raise": "seated-bent-over-rear-delt-raise",
  Hammer_Grip_Incline_DB_Bench_Press: "hammer-grip-incline-dumbbell-press",
  Lying_Dumbbell_Tricep_Extension: "lying-dumbbell-triceps-extension",
  "Standing_Palms-In_Dumbbell_Press": "palms-in-dumbbell-press",
  Dumbbell_Rear_Lunge: "dumbbell-rear-lunge",
  Smith_Machine_Bent_Over_Row: "smith-machine-bent-over-row",
  "Smith_Machine_Stiff-Legged_Deadlift": "smith-machine-stiff-legged-deadlift",
  Smith_Machine_Upright_Row: "smith-machine-upright-row",
  Smith_Machine_Calf_Raise: "smith-machine-calf-raise",
  Smith_Machine_Incline_Bench_Press: "smith-machine-incline-bench-press",
  "Smith_Machine_Close-Grip_Bench_Press": "smith-machine-close-grip-bench-press",
  Upright_Cable_Row: "cable-upright-row",
  Cable_Shrugs: "cable-shrug",
  "Rope_Straight-Arm_Pulldown": "rope-straight-arm-pulldown",
  "Scapular_Pull-Up": "scapular-pull-up",
  Air_Bike: "air-bike",
  "Jackknife_Sit-Up": "jackknife-sit-up",
  Flat_Bench_Lying_Leg_Raise: "flat-bench-leg-raise",
  Concentration_Curls: "concentration-curl",
  Dumbbell_Prone_Incline_Curl: "prone-incline-dumbbell-curl",
  Dumbbell_Incline_Row: "chest-supported-dumbbell-row",
  Dumbbell_Lying_Rear_Lateral_Raise: "chest-supported-rear-delt-raise",
  "Seated_Palm-Up_Barbell_Wrist_Curl": "seated-barbell-wrist-curl",
  Low_Cable_Crossover: "low-cable-crossover",
  Overhead_Cable_Curl: "overhead-cable-curl",
  Cable_Rear_Delt_Fly: "cable-rear-delt-fly",
  Standing_Cable_Chest_Press: "standing-cable-chest-press",
  Pallof_Press: "pallof-press",
  Inverted_Row: "inverted-row",
  Ab_Roller: "ab-roller",
  Decline_Crunch: "decline-crunch",
  Knee_Hip_Raise_On_Parallel_Bars: "captains-chair-knee-raise",
  Glute_Kickback: "glute-kickback",
  "Floor_Glute-Ham_Raise": "floor-glute-ham-raise",
  "Handstand_Push-Ups": "handstand-push-up",
  "One-Legged_Cable_Kickback": "cable-glute-kickback",
  Pull_Through: "cable-pull-through",
  Trap_Bar_Deadlift: "trap-bar-deadlift",
  Zercher_Squats: "zercher-squat",
  Barbell_Hack_Squat: "barbell-hack-squat",
  "One-Arm_Kettlebell_Swings": "kettlebell-swing",
  Landmine_Linear_Jammer: "landmine-press",
  Front_Plate_Raise: "front-plate-raise",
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

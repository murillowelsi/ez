import type { MuscleGroup, WorkoutExercise } from "@/types/exercise";
import type { Workout } from "@/types/workout";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";

/**
 * Ready-made strength workouts an athlete can log without their coach.
 *
 * They ship with the app instead of living in Firestore: athletes may not write
 * to `workouts`, and an assignment only needs an id that `getWorkoutById` resolves.
 * Finished sessions point here by id, so never rename or remove an id, nor an
 * exercise in it: change a workout by adding a new one and setting `retired` on the old.
 *
 * Photos: free-exercise-db (public domain). Texts are our own.
 */

type Lang = "en" | "pt";
type Text = Record<Lang, string>;
export type SuggestedEquipment = "none" | "dumbbells" | "gym";

const PREFIX = "suggested-";
const IMAGES = "https://cdn.jsdelivr.net/gh/yuhonas/free-exercise-db@main/exercises/";

const EXERCISES = {
  Bodyweight_Squat: { groups: ["quadriceps", "glutes"], name: { en: "Bodyweight squat", pt: "Agachamento livre sem peso" }, cue: { en: "Feet shoulder-width apart. Sit back and down with your chest up, then push the floor away.", pt: "Pés na largura dos ombros. Desça levando o quadril para trás, peito aberto, e suba empurrando o chão." } },
  Pushups: { groups: ["chest", "triceps"], name: { en: "Push-ups", pt: "Flexão de braço" }, cue: { en: "Keep your body in one straight line. Too hard? Rest your knees on the floor.", pt: "Corpo em linha reta do início ao fim. Se ficar difícil, apoie os joelhos no chão." } },
  Butt_Lift_Bridge: { groups: ["glutes"], name: { en: "Glute bridge", pt: "Elevação de quadril" }, cue: { en: "Lie on your back with your knees bent. Lift your hips, squeeze your glutes for a second and lower slowly.", pt: "Deitado de costas, joelhos dobrados. Suba o quadril, contraia o glúteo por um segundo e desça devagar." } },
  Superman: { groups: ["back"], name: { en: "Superman", pt: "Superman" }, cue: { en: "Lie face down and lift your arms and legs a little. Look at the floor, no jerking.", pt: "De barriga para baixo, eleve um pouco braços e pernas. Olhe para o chão e não dê tranco." } },
  Plank: { groups: ["core"], name: { en: "Plank", pt: "Prancha" }, cue: { en: "Elbows under your shoulders, stomach tight, hips level. Keep breathing.", pt: "Cotovelos embaixo dos ombros, barriga firme e quadril alinhado. Continue respirando." } },
  Side_Bridge: { groups: ["core"], name: { en: "Side plank", pt: "Prancha lateral" }, cue: { en: "The time is per side. Lift your hips and keep your body in one line.", pt: "O tempo é para cada lado. Suba o quadril e mantenha o corpo alinhado." } },
  Dead_Bug: { groups: ["core"], name: { en: "Dead bug", pt: "Dead bug" }, cue: { en: "Reps per side. Press your lower back into the floor and lower the opposite arm and leg slowly.", pt: "Repetições por lado. Lombar colada no chão; desça devagar o braço e a perna opostos." } },
  Goblet_Squat: { groups: ["quadriceps", "glutes"], name: { en: "Goblet squat", pt: "Agachamento goblet" }, cue: { en: "Hold the weight against your chest and squat between your knees, keeping your back straight.", pt: "Segure o peso junto ao peito e agache entre os joelhos, com as costas retas." } },
  Dumbbell_Bench_Press: { groups: ["chest", "triceps"], name: { en: "Dumbbell bench press", pt: "Supino com halteres" }, cue: { en: "Shoulder blades back on the bench. Lower with control until your elbows are level with it.", pt: "Escápulas firmes no banco. Desça com controle até os cotovelos chegarem à altura dele." } },
  "One-Arm_Dumbbell_Row": { groups: ["back", "biceps"], name: { en: "One-arm dumbbell row", pt: "Remada unilateral com halter" }, cue: { en: "Reps per arm. Keep your back flat and pull your elbow towards your hip.", pt: "Repetições por braço. Costas retas; puxe o cotovelo em direção ao quadril." } },
  "Stiff-Legged_Dumbbell_Deadlift": { groups: ["hamstrings", "glutes"], name: { en: "Stiff-legged dumbbell deadlift", pt: "Stiff com halteres" }, cue: { en: "Knees slightly bent. Push your hips back with a straight back until you feel the back of your thighs.", pt: "Joelhos levemente dobrados. Leve o quadril para trás, costas retas, até sentir a parte de trás da coxa." } },
  Dumbbell_Shoulder_Press: { groups: ["shoulders", "triceps"], name: { en: "Dumbbell shoulder press", pt: "Desenvolvimento com halteres" }, cue: { en: "Press overhead without arching your lower back.", pt: "Empurre acima da cabeça sem arquear a lombar." } },
  Leg_Press: { groups: ["quadriceps", "glutes"], name: { en: "Leg press", pt: "Leg press" }, cue: { en: "Lower until your knees are at about 90°, keeping your hips on the seat. Don't lock your knees at the top.", pt: "Desça até uns 90° nos joelhos, sem tirar o quadril do banco. Não trave os joelhos em cima." } },
  Dumbbell_Lunges: { groups: ["quadriceps", "glutes"], name: { en: "Dumbbell lunges", pt: "Avanço com halteres" }, cue: { en: "Reps per leg. Take a long step and lower straight down, upper body upright.", pt: "Repetições por perna. Passo longo, desça reto e mantenha o tronco ereto." } },
  Lying_Leg_Curls: { groups: ["hamstrings"], name: { en: "Lying leg curl", pt: "Mesa flexora" }, cue: { en: "Hips on the pad. Bend your knees fully and take two seconds to return.", pt: "Quadril apoiado. Dobre os joelhos até o fim e volte em dois segundos." } },
  Standing_Calf_Raises: { groups: ["calves"], name: { en: "Standing calf raise", pt: "Panturrilha em pé" }, cue: { en: "Go all the way up, pause, then lower until you feel a stretch.", pt: "Suba até o fim, segure um instante e desça até sentir alongar." } },
  "Wide-Grip_Lat_Pulldown": { groups: ["back", "biceps"], name: { en: "Lat pulldown", pt: "Puxada alta aberta" }, cue: { en: "Pull the bar to the top of your chest, elbows down, without swinging.", pt: "Puxe a barra até o alto do peito, cotovelos para baixo, sem balançar." } },
  Seated_Cable_Rows: { groups: ["back", "biceps"], name: { en: "Seated cable row", pt: "Remada sentada no cabo" }, cue: { en: "Sit tall and bring the handle to your stomach, squeezing your shoulder blades.", pt: "Tronco ereto; traga o puxador até a barriga juntando as escápulas." } },
  Dumbbell_Bicep_Curl: { groups: ["biceps"], name: { en: "Dumbbell curl", pt: "Rosca direta com halteres" }, cue: { en: "Keep your elbows by your sides and lower slowly.", pt: "Cotovelos ao lado do corpo e descida lenta." } },
  Triceps_Pushdown: { groups: ["triceps"], name: { en: "Triceps pushdown", pt: "Tríceps na polia" }, cue: { en: "Only your forearms move. Straighten your arms fully.", pt: "Só o antebraço se move. Estenda os braços até o fim." } },
  Split_Squat_with_Dumbbells: { groups: ["quadriceps", "glutes"], name: { en: "Split squat with dumbbells", pt: "Agachamento afundo com halteres" }, cue: { en: "Reps per leg. Back foot raised if you can; keep your weight on the front foot.", pt: "Repetições por perna. Pé de trás elevado, se conseguir; peso no pé da frente." } },
  Single_Leg_Glute_Bridge: { groups: ["glutes", "hamstrings"], name: { en: "Single-leg glute bridge", pt: "Elevação de quadril unilateral" }, cue: { en: "Reps per leg. Keep your hips level all the way up.", pt: "Repetições por perna. Mantenha o quadril nivelado durante a subida." } },
  Dumbbell_Step_Ups: { groups: ["quadriceps", "glutes"], name: { en: "Dumbbell step-ups", pt: "Subida no banco com halteres" }, cue: { en: "Reps per leg. Push with the leg on the bench, not the one on the floor.", pt: "Repetições por perna. Empurre com a perna que está no banco, não com a do chão." } },
  Standing_Dumbbell_Calf_Raise: { groups: ["calves"], name: { en: "Dumbbell calf raise", pt: "Panturrilha com halteres" }, cue: { en: "Stand on a step if you have one. Up in one second, down in three.", pt: "Use um degrau, se tiver. Suba em um segundo e desça em três." } },
} satisfies Record<string, { groups: MuscleGroup[]; name: Text; cue: Text }>;

type ExerciseKey = keyof typeof EXERCISES;
/** exercise, sets, reps (or "30s"), rest in seconds */
type Row = [ExerciseKey, number, string, number];

interface Template {
  id: string;
  name: Text;
  equipment: SuggestedEquipment;
  /** Muscles it is about: decides what is recommended after the last sessions */
  focus: MuscleGroup[];
  rows: Row[];
  /** No longer offered, still readable in the history */
  retired?: boolean;
}

const TEMPLATES: Template[] = [
  {
    id: "full-body-home",
    name: { en: "Full body at home", pt: "Corpo inteiro em casa" },
    equipment: "none",
    focus: ["quadriceps", "chest", "back"],
    rows: [["Bodyweight_Squat", 3, "15", 60], ["Pushups", 3, "8-12", 60], ["Butt_Lift_Bridge", 3, "15", 45], ["Superman", 3, "12", 45], ["Plank", 3, "30s", 45]],
  },
  {
    id: "full-body-dumbbells",
    name: { en: "Full body with dumbbells", pt: "Corpo inteiro com halteres" },
    equipment: "dumbbells",
    focus: ["quadriceps", "chest", "back"],
    rows: [["Goblet_Squat", 3, "10", 90], ["Dumbbell_Bench_Press", 3, "10", 90], ["One-Arm_Dumbbell_Row", 3, "10", 60], ["Stiff-Legged_Dumbbell_Deadlift", 3, "10", 90], ["Dumbbell_Shoulder_Press", 3, "10", 60], ["Plank", 3, "40s", 45]],
  },
  {
    id: "lower-gym",
    name: { en: "Legs and glutes", pt: "Pernas e glúteos" },
    equipment: "gym",
    focus: ["quadriceps", "hamstrings", "glutes"],
    rows: [["Leg_Press", 3, "10-12", 90], ["Dumbbell_Lunges", 3, "10", 75], ["Lying_Leg_Curls", 3, "12", 60], ["Butt_Lift_Bridge", 3, "15", 45], ["Standing_Calf_Raises", 3, "15", 45]],
  },
  {
    id: "upper-gym",
    name: { en: "Chest, back and arms", pt: "Peito, costas e braços" },
    equipment: "gym",
    focus: ["chest", "back", "shoulders"],
    rows: [["Dumbbell_Bench_Press", 3, "8-12", 90], ["Wide-Grip_Lat_Pulldown", 3, "10-12", 75], ["Dumbbell_Shoulder_Press", 3, "10", 75], ["Seated_Cable_Rows", 3, "10-12", 75], ["Dumbbell_Bicep_Curl", 2, "12", 45], ["Triceps_Pushdown", 2, "12", 45]],
  },
  {
    id: "runner-legs",
    name: { en: "Strength for running and cycling", pt: "Força para corrida e pedal" },
    equipment: "dumbbells",
    focus: ["quadriceps", "glutes", "calves"],
    rows: [["Split_Squat_with_Dumbbells", 3, "8", 75], ["Dumbbell_Step_Ups", 3, "10", 60], ["Single_Leg_Glute_Bridge", 3, "12", 45], ["Standing_Dumbbell_Calf_Raise", 3, "15", 45], ["Side_Bridge", 2, "30s", 30]],
  },
  {
    id: "core-home",
    name: { en: "Quick core", pt: "Core rápido" },
    equipment: "none",
    focus: ["core"],
    rows: [["Plank", 3, "30s", 30], ["Dead_Bug", 3, "10", 30], ["Side_Bridge", 2, "20s", 30], ["Superman", 3, "12", 30]],
  },
];

const EPOCH = new Date(0);

const currentLanguage = (): Lang => {
  try {
    return localStorage.getItem("preferredLanguage") === "pt" ? "pt" : "en";
  } catch {
    return "en";
  }
};

const toWorkout = (template: Template, lang: Lang): Workout => ({
  id: PREFIX + template.id,
  name: template.name[lang],
  type: "strength",
  stages: [],
  exercises: template.rows.map(([key, sets, reps, restSeconds], order): WorkoutExercise => {
    const exercise = EXERCISES[key];
    return {
      id: `${template.id}-${order}`,
      // Same id in every suggestion, so the last load used carries over between them
      exerciseId: PREFIX + key,
      sets,
      reps,
      restSeconds,
      order,
      exerciseName: exercise.name[lang],
      exerciseMuscleGroups: exercise.groups,
      exerciseInstructions: exercise.cue[lang],
      exerciseImageUrls: [0, 1].map((n) => `${IMAGES}${key}/${n}.jpg`),
    };
  }),
  authorId: "",
  createdAt: EPOCH,
  updatedAt: EPOCH,
});

export const isSuggestedWorkoutId = (id: string) => id.startsWith(PREFIX);

export const getSuggestedWorkout = (id: string, lang: Lang = currentLanguage()): Workout | null => {
  const template = TEMPLATES.find((item) => PREFIX + item.id === id);
  return template ? toWorkout(template, lang) : null;
};

/** Every one, retired included: for screens that show past sessions */
export const getAllSuggestedWorkouts = (lang: Lang = currentLanguage()): Workout[] =>
  TEMPLATES.map((template) => toWorkout(template, lang));

export interface SuggestedWorkout {
  workout: Workout;
  equipment: SuggestedEquipment;
  minutes: number;
}

/** About 40 s of work per set plus its rest, and a minute to set up each exercise; to the nearest 5 */
const estimateMinutes = (rows: Row[]) =>
  Math.round(rows.reduce((total, [, sets, , rest]) => total + sets * (40 + rest) + 60, 0) / 300) * 5;

const DAY = 24 * 60 * 60 * 1000;
/** Beyond this a muscle counts as fully rested */
const RESTED_DAYS = 7;

/**
 * Suggestions with the best one for `date` first: the one whose muscles have rested
 * the longest since the athlete's last strength sessions. Ties keep the order above.
 */
export const suggestStrengthWorkouts = (
  assignments: AssignmentWithWorkout[],
  date: Date,
  lang: Lang = currentLanguage()
): SuggestedWorkout[] => {
  const rested = new Map<MuscleGroup, number>();
  for (const a of assignments) {
    if (!a.completedAt || a.workout.type !== "strength") continue;
    const days = Math.abs(date.getTime() - a.scheduledDate.getTime()) / DAY;
    for (const group of a.workout.exercises?.flatMap((e) => e.exerciseMuscleGroups ?? []) ?? []) {
      rested.set(group, Math.min(rested.get(group) ?? RESTED_DAYS, days));
    }
  }
  const restOf = (template: Template) => Math.min(...template.focus.map((group) => rested.get(group) ?? RESTED_DAYS));
  return TEMPLATES.filter((template) => !template.retired)
    .sort((a, b) => restOf(b) - restOf(a))
    .map((template) => ({ workout: toWorkout(template, lang), equipment: template.equipment, minutes: estimateMinutes(template.rows) }));
};

/**
 * Sends one invented workout of each sport to YOUR OWN Intervals.icu calendar, to see how they
 * arrive on the watch.
 *
 *   npx vite-node scripts/intervals/test-send.ts             # send (again: replaces the last test)
 *   npx vite-node scripts/intervals/test-send.ts -- --remove # take them off the calendar
 *
 * Asks for the personal API key (Intervals.icu > Settings > Developer Settings) without showing it
 * and doesn't store it. Only for a test on your own account: athletes connect with OAuth.
 */
import { format } from "date-fns";
import type { Workout, WorkoutStage } from "../../src/types/workout";
import { toIntervalsWorkout } from "../../src/utils/intervalsWorkout";

const API = process.env.INTERVALS_API ?? "https://intervals.icu/api/v1";
const MARK = "ez-test-";

const askHidden = (question: string): Promise<string> =>
  new Promise((resolve) => {
    const { stdin, stdout } = process;
    if (!stdin.isTTY) return resolve("");
    stdout.write(question);
    stdin.setRawMode(true);
    let text = "";
    const onData = (data: Buffer) => {
      for (const c of data.toString("utf8")) {
        if (c === "\u0003") process.exit(1);
        if (c === "\r" || c === "\n") {
          stdin.off("data", onData);
          stdin.setRawMode(false);
          stdin.pause();
          stdout.write("\n");
          return resolve(text.trim());
        }
        text = c === "\u007f" ? text.slice(0, -1) : text + c;
      }
    };
    stdin.on("data", onData);
  });

const fail = (message: string): never => {
  console.error(`\n✗ ${message}`);
  process.exit(1);
};

const key = process.env.INTERVALS_API_KEY || (await askHidden("Cole a chave do Intervals.icu (não aparece na tela) e aperte Enter: "));
if (!key) fail("Nenhuma chave informada.");

const call = async (path: string, init: RequestInit = {}) => {
  const res = await fetch(`${API}/athlete/0${path}`, {
    ...init,
    signal: AbortSignal.timeout(20_000),
    headers: { Authorization: `Basic ${btoa(`API_KEY:${key}`)}`, "Content-Type": "application/json" },
  });
  if (res.status === 401 || res.status === 403) fail("O Intervals.icu recusou a chave. Confira se copiou inteira.");
  if (!res.ok) fail(`O Intervals.icu respondeu ${res.status}: ${(await res.text()).slice(0, 300)}`);
  return res.json();
};

const day = (offset: number) => format(new Date(Date.now() + offset * 86_400_000), "yyyy-MM-dd");

interface SentEvent {
  id: number;
  name?: string;
  external_id?: string;
  moving_time?: number;
  workout_doc?: { steps?: unknown[] };
  push_errors?: { service?: string; message?: string }[];
}

const athlete = await call("");
const old: SentEvent[] = (await call(`/events?oldest=${day(-14)}&newest=${day(14)}`)).filter((e: SentEvent) => e.external_id?.startsWith(MARK));
if (old.length) await call("/events/bulk-delete", { method: "PUT", body: JSON.stringify(old.map(({ id }) => ({ id }))) });
if (process.argv.includes("--remove")) {
  console.log(`✓ ${old.length} treino(s) de teste tirado(s) do calendário.`);
  process.exit(0);
}

const settingsOf = (sport: string) => athlete.sportSettings?.find((s: { types?: string[] }) => s.types?.includes(sport));

let n = 0;
const step = (type: WorkoutStage["type"], duration: WorkoutStage["duration"], intensity: WorkoutStage["intensity"] = { type: "none" }): WorkoutStage => ({
  id: `t${++n}`, type, duration, intensity,
});
const min = (value: number) => ({ type: "time", value, unit: "min" }) as const;

const metres = (value: number) => ({ type: "distance", value, unit: "m" }) as const;

const workouts: Pick<Workout, "name" | "type" | "stages" | "exercises">[] = [
  {
    name: "EZ teste: corrida 4 × 400 m",
    type: "running",
    stages: [
      step("warmup", min(10), { type: "customHeartRate", min: 120, max: 140 }),
      {
        ...step("repeat", { type: "lapButton" }),
        repeatCount: 4,
        stages: [
          step("interval", { type: "distance", value: 400, unit: "m" }, { type: "pace", min: 4.3, max: 4.45 }),
          step("recovery", { type: "time", value: 90, unit: "sec" }),
        ],
      },
      step("cooldown", { type: "lapButton" }),
    ],
  },
  {
    name: "EZ teste: bike 3 × 5 min",
    type: "cycling",
    stages: [
      step("warmup", min(10), { type: "powerZone", value: 2 }),
      { ...step("repeat", { type: "lapButton" }), repeatCount: 3, stages: [step("bike", min(5), { type: "customPower", min: 190, max: 210 }), step("recovery", min(3))] },
      step("cooldown", min(10)),
    ],
  },
  {
    name: "EZ teste: natação 4 × 100 m",
    type: "swimming",
    stages: [
      step("warmup", metres(200), { type: "effortBased", value: 3 }),
      {
        ...step("repeat", { type: "lapButton" }),
        repeatCount: 4,
        stages: [step("swim", metres(100), { type: "targetPace", min: 1.5, max: 2 }), step("rest", { type: "time", value: 20, unit: "sec" })],
      },
      { ...step("swim", metres(100)), strokeType: "backstroke", equipment: "fins" },
      step("cooldown", metres(100)),
    ],
  },
  {
    name: "EZ teste: força",
    type: "strength",
    stages: [],
    exercises: [
      { id: "1", exerciseId: "1", order: 1, exerciseName: "Barbell Squat", sets: 3, reps: "8-10", weight: "40", restSeconds: 90 },
      { id: "2", exerciseId: "2", order: 2, exerciseName: "Push-up", sets: 3, reps: "12", restSeconds: 60 },
      { id: "3", exerciseId: "3", order: 3, exerciseName: "Plank", sets: 2, reps: "30s", restSeconds: 30 },
    ],
  },
];

const events = workouts.map((w, i) => {
  const out = toIntervalsWorkout(w, {
    zones: { power: { base: 200 } },
    lthr: settingsOf(w.type === "running" ? "Run" : "Ride")?.lthr,
  });
  if (out.lost.some((l) => l.reason === "noHrBase")) {
    console.log(`! ${w.name}: sem limiar cardíaco no Intervals.icu, o aquecimento vai sem alvo de batimento.`);
  }
  const { type, name, description, target } = out;
  return { category: "WORKOUT", start_date_local: `${day(Math.floor(i / 2))}T00:00:00`, type, name, description, target, external_id: `${MARK}${i + 1}` };
});

const sent: SentEvent[] = await call("/events/bulk?upsert=false&upsertOnUid=false&updatePlanApplied=false", { method: "POST", body: JSON.stringify(events) });

const connected = athlete.icu_garmin_training;
const uploads = athlete.icu_garmin_upload_workouts;
for (const e of sent) {
  console.log(`\n✓ ${e.name}: ${e.workout_doc?.steps?.length ?? 0} blocos, ${Math.round((e.moving_time ?? 0) / 60)} min`);
  console.log(JSON.stringify(e.workout_doc?.steps, null, 1)?.replace(/\n\s*/g, " "));
  for (const p of e.push_errors ?? []) console.log(`  ! ${p.service}: ${p.message}`);
}
console.log(`\nGarmin ligado: ${connected ? "sim" : "NÃO"} · Envio de treinos ao Garmin: ${uploads ? "sim" : "NÃO"}`);
console.log(connected && uploads
  ? "Agora abra o Garmin Connect no celular, sincronize o relógio e procure os treinos de hoje e amanhã."
  : "Ligue o Garmin e marque \"Upload planned workouts\" nas configurações do Intervals.icu, e rode de novo.");

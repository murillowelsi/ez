import { describe, expect, it } from "vitest";
import type { Workout, WorkoutStage } from "@/types/workout";
import { splitTitle, libraryItems, librarySections, libraryTitle, matchesSearch, workoutTotal } from "./workoutLibrary";

const L = { stage: (t: string) => t, lap: "lap" };
let n = 0;
const st = (type: WorkoutStage["type"], value: number, unit: "km" | "m" | "min" | "sec", zone?: number): WorkoutStage => ({
  id: `s${n++}`,
  type,
  duration: { type: unit === "km" || unit === "m" ? "distance" : "time", value, unit },
  intensity: zone ? { type: "heartRateZone", value: zone } : { type: "none" },
});
const rep = (repeatCount: number, stages: WorkoutStage[]): WorkoutStage => ({
  id: `s${n++}`, type: "repeat", duration: { type: "lapButton" }, intensity: { type: "none" }, repeatCount, stages,
});
const wk = (name: string, stages: WorkoutStage[], extra: Partial<Workout> = {}): Workout => ({
  id: `w${n++}`, name, type: "running", stages, authorId: "a", createdAt: new Date(0), updatedAt: new Date(0), ...extra,
});

describe("libraryTitle", () => {
  it("drops what the icon already says and shortens units", () => {
    expect(libraryTitle(wk("Running Workout (7 km Z2)", []), "")).toBe("7 km Z2");
    expect(libraryTitle(wk("Cycling Workout (1 hour 15 minutes Z2)", []), "")).toBe("1 h 15 min Z2");
    expect(libraryTitle(wk("Running Workout (2 minutes Z5 + 1 minutes 30 seconds Z2 x 7)", []), "")).toBe("2 min Z5 + 1 min 30 s Z2\u00a0×\u00a07");
  });
  it("drops the sport of an automatic name, but not of a typed one", () => {
    expect(libraryTitle(wk("Run 7 km · Z2", []), "")).toBe("7 km · Z2");
    expect(libraryTitle(wk("Run with hills", []), "")).toBe("Run with hills");
  });
  it("shows the content of a workout that was never named, and leaves real names alone", () => {
    expect(libraryTitle(wk("Running Workout", []), "6 km Z2")).toBe("6 km Z2");
    expect(libraryTitle(wk("Running Workout", []), "")).toBe("Running Workout");
    expect(libraryTitle(wk("Long run (hilly)", []), "")).toBe("Long run (hilly)");
  });
});

describe("libraryItems", () => {
  it("describes intervals from their stages", () => {
    const [item] = libraryItems([wk("A", [st("warmup", 10, "min"), rep(6, [st("interval", 5, "min", 3), st("recovery", 90, "sec")])])], L);
    expect(item.summary).toBe("10 min warmup · 6 × (5 min Z3 + 1 min 30 s recovery)");
    expect(item.total).toBe("49 min");
    expect(item.profile).toHaveLength(13);
  });
  it("puts identical workouts together, but not ones that differ", () => {
    const items = libraryItems([
      wk("Running Workout (6 km Z2)", [st("run", 6, "km", 2)]),
      wk("Running Workout (6 km Z2)", [st("run", 6, "km", 2)]),
      wk("Running Workout (6 km Z2)", [st("run", 6, "km", 3)]),
      wk("Running Workout (6 km Z2)", [st("run", 6, "km", 2)], { notes: "Hills" }),
    ], L);
    expect(items.map((i) => i.copies.length)).toEqual([1, 0, 0]);
  });
  it("gives no total when time and distance are mixed", () => {
    expect(workoutTotal(wk("A", [st("run", 1, "km"), st("rest", 1, "min")]))).toBe("");
  });
});

describe("librarySections", () => {
  it("separates steady from intervals and sorts short to long", () => {
    const sections = librarySections(libraryItems([
      wk("16 km", [st("run", 16, "km")]),
      wk("Reps", [rep(5, [st("interval", 800, "m")])]),
      wk("6 km", [st("run", 6, "km")]),
    ], L));
    expect(sections.map((s) => [s.key, s.items.map((i) => i.title)])).toEqual([
      ["running-steady", ["6 km", "16 km"]],
      ["running-intervals", ["Reps"]],
    ]);
  });
});

describe("matchesSearch", () => {
  it("ignores accents and looks at the content", () => {
    const [item] = libraryItems([wk("Força", [st("run", 6, "km", 2)], { notes: "Subida" })], L);
    expect(matchesSearch(item, "forca 6 km")).toBe(true);
    expect(matchesSearch(item, "subida")).toBe(true);
    expect(matchesSearch(item, "bike")).toBe(false);
  });
});

describe("splitTitle", () => {
  it.each([
    ["10 km · 6:00–6:30 /km", "10 km", "6:00–6:30 /km"],
    ["1 h 10 min · 6:30–6:45 /km", "1 h 10 min", "6:30–6:45 /km"],
    ["4 km · Z2 (after bike)", "4 km", "Z2 (after bike)"],
    ["7 km Z2", "7 km", "Z2"],
    ["1 h 15 min Z2", "1 h 15 min", "Z2"],
    ["45 min steady", "45 min", "steady"],
    ["45–55 min easy", "45–55 min", "easy"],
    ["40 min (speed 6)", "40 min", "speed 6"],
    ["4 × 5 min at 5:45–6:00 /km, 1 min 30 s easy", "4 × 5 min", "5:45–6:00 /km · 1 min 30 s easy"],
    ["4 × 5 min a 5:45–6:00 /km, 2 min leve", "4 × 5 min", "5:45–6:00 /km · 2 min leve"],
    ["6 × 4 min, 2 min easy", "6 × 4 min", "2 min easy"],
  ])("%s", (title, size, how) => expect(splitTitle(title)).toEqual({ size, how }));

  it.each(["Run/walk 40 min (20 s run, 40 s walk)", "2 min Z5 + 1 min 30 s Z2 × 5", "Corrida: intervalado 5 × 800 m", "6 × 400 m"])(
    "leaves %s whole",
    (title) => expect(splitTitle(title)).toEqual({ size: title, how: "" })
  );
});

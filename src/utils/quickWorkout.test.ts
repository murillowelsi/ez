import { describe, expect, it } from "vitest";
import type { Workout, WorkoutFormData } from "@/types/workout";
import { autoName, copyStages, findSameWorkout, isComplete, patchStage, quickStages } from "./quickWorkout";

const L = { stage: (t: string) => t, lap: "lap" };
const saved = (data: WorkoutFormData): Workout => ({ ...data, id: "saved", authorId: "a", createdAt: new Date(0), updatedAt: new Date(0) });

describe("quick workouts", () => {
  it("start valid and name themselves", () => {
    expect(autoName("running", quickStages("running", "steady"), L, "en")).toBe("6 km Z2");
    expect(autoName("cycling", quickStages("cycling", "intervals"), L, "en")).toBe("6 × (5 min Z3 + 3 min Z2)");
    expect(isComplete(quickStages("swimming", "intervals"))).toBe(true);
  });
  it("change a number inside a block without touching the original", () => {
    const original = quickStages("running", "intervals");
    const inner = original[1].stages![0];
    const changed = patchStage(original, inner.id, { duration: { type: "time", value: undefined, unit: "min" } });
    expect(isComplete(changed)).toBe(false);
    expect(isComplete(original)).toBe(true);
  });
});

describe("findSameWorkout", () => {
  const stages = quickStages("running", "steady");
  const library = [saved({ name: "Rodagem leve", type: "running", stages })];

  it("finds the same content under another name", () => {
    expect(findSameWorkout(library, { name: "6 km", type: "running", stages: copyStages(stages) })?.id).toBe("saved");
  });
  it("finds the same name, ignoring case and accents", () => {
    expect(findSameWorkout(library, { name: "rodagem  LEVÉ", type: "running", stages: [] })?.id).toBe("saved");
  });
  it("lets different numbers and other sports through", () => {
    const longer = patchStage(copyStages(stages), "", {}).map((s) => ({ ...s, duration: { ...s.duration, value: 7 } }));
    expect(findSameWorkout(library, { name: "7 km Z2", type: "running", stages: longer })).toBeUndefined();
    expect(findSameWorkout(library, { name: "Rodagem leve", type: "cycling", stages })).toBeUndefined();
  });
});

import { describe, expect, it } from "vitest";
import type { Exercise, WorkoutExercise } from "@/types/exercise";
import { asksForLoad, nextOpenSet } from "./focusSession";

const sets = (done: string) => [...done].map((c) => ({ completed: c === "x" }));
const next = (state: Record<string, string>, from?: { exerciseId: string; setIndex: number }) =>
  nextOpenSet(Object.keys(state), (id) => sets(state[id]), from);

describe("nextOpenSet", () => {
  it("goes set by set, then to the next exercise", () => {
    expect(next({ a: "...", b: "..." })).toEqual({ exerciseId: "a", setIndex: 0 });
    expect(next({ a: "x..", b: "..." }, { exerciseId: "a", setIndex: 0 })).toEqual({ exerciseId: "a", setIndex: 1 });
    expect(next({ a: "xxx", b: "..." }, { exerciseId: "a", setIndex: 2 })).toEqual({ exerciseId: "b", setIndex: 0 });
  });

  it("stays on the exercise the athlete jumped to, and comes back for what was left", () => {
    expect(next({ a: "...", b: "x.." }, { exerciseId: "b", setIndex: 0 })).toEqual({ exerciseId: "b", setIndex: 1 });
    expect(next({ a: "x..", b: "xxx" }, { exerciseId: "b", setIndex: 2 })).toEqual({ exerciseId: "a", setIndex: 1 });
    expect(next({ a: "..x", b: "..." }, { exerciseId: "a", setIndex: 2 })).toEqual({ exerciseId: "a", setIndex: 0 });
  });

  it("ends when every set is done", () => {
    expect(next({ a: "xx", b: "x" }, { exerciseId: "b", setIndex: 0 })).toBeNull();
    expect(next({})).toBeNull();
  });
});

describe("asksForLoad", () => {
  const item = (over: Partial<WorkoutExercise> = {}): WorkoutExercise => ({ id: "1", exerciseId: "own", sets: 3, reps: "10", restSeconds: 60, order: 0, ...over });
  const ask = (over: Partial<WorkoutExercise>, more: Partial<Parameters<typeof asksForLoad>[0]> = {}) =>
    asksForLoad({ item: item(over), sets: [{ reps: "", weight: "" }], ...more });

  it("asks on loaded and on unknown exercises", () => {
    expect(ask({})).toBe(true);
    expect(ask({ exerciseId: "suggested-Dumbbell_Bench_Press" })).toBe(true);
    expect(ask({ weight: "20" })).toBe(true);
  });

  it("doesn't ask for a plank, a push-up or a body weight exercise", () => {
    expect(ask({ reps: "30s" })).toBe(false);
    expect(ask({ exerciseId: "suggested-Pushups" })).toBe(false);
    expect(ask({ weight: "peso corporal" })).toBe(false);
    expect(ask({}, { exercise: { equipment: ["bodyweight", "bench"] } as Exercise })).toBe(false);
  });

  it("follows what the athlete really did", () => {
    expect(ask({ exerciseId: "suggested-Pushups" }, { history: [{ reps: "10", weight: "5" }] })).toBe(true);
    expect(ask({}, { history: [{ reps: "10", weight: "" }] })).toBe(false);
    expect(ask({ reps: "30s" }, { sets: [{ reps: "", weight: "10" }] })).toBe(true);
  });
});

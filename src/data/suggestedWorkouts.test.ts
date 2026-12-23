import { describe, expect, it } from "vitest";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { parseTimedReps } from "@/utils/timedReps";
import { getAllSuggestedWorkouts, getSuggestedWorkout, isSuggestedWorkoutId, suggestStrengthWorkouts } from "./suggestedWorkouts";

const today = new Date(2026, 11, 23);
const done = (workoutId: string, daysAgo: number) =>
  ({
    completedAt: today,
    scheduledDate: new Date(2026, 11, 23 - daysAgo),
    workout: getSuggestedWorkout(workoutId, "en"),
  }) as AssignmentWithWorkout;

describe("suggested workouts", () => {
  it("resolves every suggestion by id, in both languages, with unique exercise rows", () => {
    for (const workout of getAllSuggestedWorkouts("en")) {
      expect(isSuggestedWorkoutId(workout.id)).toBe(true);
      expect(getSuggestedWorkout(workout.id, "pt")?.exercises).toHaveLength(workout.exercises!.length);
      const ids = workout.exercises!.map((e) => e.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const e of workout.exercises!) {
        expect(/^\d+(-\d+)?$/.test(e.reps!) || parseTimedReps(e.reps)).toBeTruthy();
      }
    }
    expect(getSuggestedWorkout("suggested-unknown")).toBeNull();
    expect(isSuggestedWorkoutId("demo-wk-strength-lower")).toBe(false);
  });

  it("starts a new athlete with the full body workout that needs no equipment", () => {
    expect(suggestStrengthWorkouts([], today, "en")[0].workout.id).toBe("suggested-full-body-home");
  });

  it("recommends the upper body the day after legs", () => {
    expect(suggestStrengthWorkouts([done("suggested-lower-gym", 1)], today, "en")[0].workout.id).toBe("suggested-upper-gym");
  });

  it("ignores sessions that were not completed", () => {
    const pending = { ...done("suggested-lower-gym", 1), completedAt: null };
    expect(suggestStrengthWorkouts([pending], today, "en")[0].workout.id).toBe("suggested-full-body-home");
  });
});

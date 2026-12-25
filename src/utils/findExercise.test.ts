import { describe, expect, it } from "vitest";
import { exerciseMedia } from "@/components/athlete/session/ExerciseMedia";
import { getAllSuggestedWorkouts } from "@/data/suggestedWorkouts";
import type { Exercise } from "@/types/exercise";
import { findExercise } from "./findExercise";

const suggested = getAllSuggestedWorkouts("en").flatMap((w) => w.exercises ?? []);
/** The coach's own exercises, each with a video that has no animation */
const library = suggested.map((e, i) => ({ id: `lib-${i}`, name: e.exerciseName, videoUrl: "https://youtu.be/AAAAAAAAAAA" }) as Exercise);

describe("findExercise", () => {
  it("keeps the animation of a suggested exercise when the coach has one with the same name", () => {
    expect(suggested.filter((item) => !exerciseMedia(item, findExercise(library, item)).animation)).toEqual([]);
  });

  it("finds by id first, and by name for old workouts", () => {
    const item = { ...suggested[0], exerciseId: "deleted" };
    expect(findExercise(library, { ...item, exerciseId: "lib-1" })?.id).toBe("lib-1");
    expect(findExercise(library, item)?.id).toBe("lib-0");
    expect(findExercise(library, { ...item, exerciseName: undefined })).toBeUndefined();
  });
});

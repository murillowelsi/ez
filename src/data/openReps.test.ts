import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { getAllSuggestedWorkouts } from "./suggestedWorkouts";
import { openRepsInstructions } from "./openRepsInstructions";
import { exerciseInstructions, nameInWorkout, openRepsFor, workoutExerciseTitle, openRepsIds, openRepsLoop, openRepsStill } from "./openReps";

describe("openRepsFor", () => {
  it("replaces the third-party videos on the list, whatever the link looks like", () => {
    expect(openRepsFor({ videoUrl: "https://www.youtube.com/watch?v=pvIjsG5Svck&t=3s" })).toBe("plank");
    expect(openRepsFor({ videoUrl: "https://youtu.be/pvIjsG5Svck" })).toBe("plank");
  });

  it("keeps any other video, also on an exercise that has an animation", () => {
    expect(openRepsFor({ videoUrl: "https://youtu.be/AAAAAAAAAAA" })).toBeNull();
    expect(openRepsFor({ videoUrl: "https://youtu.be/AAAAAAAAAAA", exerciseDbId: "fed:Plank" })).toBeNull();
    expect(openRepsFor({ videoUrl: "https://youtu.be/AAAAAAAAAAA", exerciseId: "QRHHIqdXcjdQDyHuMpuA" })).toBeNull();
  });

  it("never replaces a video recorded by Edgar", () => {
    const edgar = [
      "42kB_M80aAc", "6AwHW2-Ou5k", "8hestQ_1T54", "AXDmorGT354", "BtNHBe5VXxY", "CKd6TFflGEg",
      "KYk4wcK4VVk", "NNFVyeAUSQA", "R_NsXAk74kY", "ZoPwEJs9wBs", "_PxxTwPjxv0", "j8sVMZhxob8",
      "jIlWyMFDHYg", "mPOf92xXsaE", "oDuTGpAc43I", "xxR-q2rwL28", "ykEJSph3bU0",
    ];
    expect(edgar.filter((id) => openRepsFor({ videoUrl: `https://youtu.be/${id}` }))).toEqual([]);
  });

  it("finds catalog, suggested and video-less library exercises", () => {
    expect(openRepsFor({ exerciseDbId: "fed:Pushups" })).toBe("push-ups");
    expect(openRepsFor({ exerciseId: "suggested-Leg_Press" })).toBe("leg-press");
    expect(openRepsFor({ videoUrl: "", exerciseId: "QRHHIqdXcjdQDyHuMpuA" })).toBe("incline-treadmill-walk");
  });

  it("animates every exercise of the suggested workouts", () => {
    const ids = getAllSuggestedWorkouts("en").flatMap((w) => (w.exercises ?? []).map((e) => e.exerciseId));
    expect(ids.length).toBeGreaterThan(20);
    expect(ids.filter((exerciseId) => !openRepsFor({ exerciseId }))).toEqual([]);
  });

  it("returns null when there is no animation", () => {
    expect(openRepsFor({})).toBeNull();
    expect(openRepsFor({ exerciseDbId: "fed:Zottman_Curl" })).toBeNull();
    expect(openRepsFor({ exerciseDbId: "fed:constructor" })).toBeNull();
  });

  it("has both files for every animation", () => {
    const missing = openRepsIds.flatMap((id) => [openRepsLoop(id), openRepsStill(id)]).filter((path) => !existsSync(`public${path}`));
    expect(missing).toEqual([]);
  });
});

describe("exerciseInstructions", () => {
  const imported = new Date("2026-01-01T10:00:00Z");
  const edited = new Date("2026-01-02T10:00:00Z");

  it("has both languages, with the same steps, for every animation", () => {
    const incomplete = openRepsIds.filter((id) => {
      const steps = openRepsInstructions[id];
      return !steps?.name.en || !steps.name.pt || steps.en.length === 0 || steps.en.length !== steps.pt.length;
    });
    expect(incomplete).toEqual([]);
  });

  it("follows the reader's language when the exercise has no text", () => {
    expect(exerciseInstructions("plank", "pt", "")).toMatch(/^1\. Apoie/);
    expect(exerciseInstructions("plank", "en", undefined)).toMatch(/^1\. Support/);
  });

  it("keeps what the coach wrote", () => {
    expect(exerciseInstructions("plank", "pt", "Do Edgar")).toBe("Do Edgar");
    expect(exerciseInstructions("plank", "pt", "Do Edgar", { exerciseDbId: "fed:Plank", createdAt: imported, updatedAt: edited })).toBe("Do Edgar");
    expect(exerciseInstructions(null, "pt", "Do Edgar")).toBe("Do Edgar");
  });

  it("translates a catalog import nobody edited", () => {
    expect(exerciseInstructions("plank", "pt", "Get into a prone position", { exerciseDbId: "fed:Plank", createdAt: imported, updatedAt: imported })).toMatch(/^1\. Apoie/);
  });
});

describe("names", () => {
  const item = { id: "1", exerciseId: "x", sets: 3, restSeconds: 60, order: 0, exerciseName: "Plank Bodyweight" };
  const video = "https://youtu.be/pvIjsG5Svck";

  it("uses OpenReps' name in the reader's language when there is an animation", () => {
    expect(workoutExerciseTitle({ ...item, exerciseVideoUrl: video }, undefined, "pt")).toBe("Prancha");
    expect(workoutExerciseTitle({ ...item, exerciseVideoUrl: video }, undefined, "en")).toBe("Plank");
    expect(nameInWorkout({ exercises: [{ ...item, exerciseVideoUrl: video }] }, "x")).toBe("Plank");
  });

  it("keeps the stored name otherwise", () => {
    expect(workoutExerciseTitle(item, undefined, "pt")).toBe("Plank Bodyweight");
    expect(nameInWorkout({ exercises: [item] }, "y")).toBe("");
  });
});

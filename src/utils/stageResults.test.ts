import { describe, expect, it } from "vitest";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { measuredStageTimes } from "./stageResults";

const assignment = (stageTimes: unknown) =>
  ({
    workout: {
      type: "running",
      stages: [
        { type: "run", intensity: { type: "pace", min: 5.3, max: 5.45 } },
        { type: "cooldown", intensity: { type: "none" } },
      ],
    },
    activityData: { stageTimes },
  }) as unknown as AssignmentWithWorkout;

describe("measuredStageTimes", () => {
  it("leaves out a time that is only the planned pace", () => {
    expect(measuredStageTimes(assignment([{ stageIndex: 0, time: 330 }]))).toEqual([]);
  });
  it("keeps a time that differs from the plan, or has no plan to compare with", () => {
    const times = [{ stageIndex: 0, time: 341 }, { stageIndex: 1, time: 600 }];
    expect(measuredStageTimes(assignment(times))).toEqual(times);
  });
  it("copes with missing data and stages that no longer exist", () => {
    expect(measuredStageTimes(assignment(undefined))).toEqual([]);
    expect(measuredStageTimes(assignment([{ stageIndex: 9, time: 300 }]))).toEqual([]);
  });
});

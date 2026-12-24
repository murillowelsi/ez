import { describe, expect, it } from "vitest";
import type { WorkoutStage, WorkoutType } from "@/types/workout";
import { toIntervalsWorkout } from "./intervalsWorkout";

let n = 0;
const stage = (over: Partial<WorkoutStage>): WorkoutStage => ({
  id: `s${++n}`,
  type: "run",
  duration: { type: "time", value: 10, unit: "min" },
  intensity: { type: "none" },
  ...over,
});
const convert = (stages: WorkoutStage[], type: WorkoutType = "running", options = {}) => toIntervalsWorkout({ name: "Test", type, stages }, options);
const line = (over: Partial<WorkoutStage>, type?: WorkoutType, options = {}) => convert([stage(over)], type, options).description;

describe("toIntervalsWorkout", () => {
  it("writes a run with a repeat, a blank line on each side of it", () => {
    const out = convert([
      stage({ type: "warmup" }),
      stage({
        type: "repeat",
        repeatCount: 4,
        stages: [
          stage({ type: "interval", duration: { type: "distance", value: 400, unit: "m" }, intensity: { type: "pace", min: 4.3, max: 4.45 } }),
          stage({ type: "recovery", duration: { type: "time", value: 90, unit: "sec" } }),
        ],
      }),
      stage({ type: "cooldown", duration: { type: "lapButton" } }),
    ]);
    expect(out.description).toBe(
      [
        "- Warmup 10m intensity=warmup",
        "",
        "4x",
        "- Interval 400mtr 4:45-4:30/km Pace intensity=interval",
        "- Recovery 1m30s intensity=recovery",
        "",
        "- Cooldown 10m press lap intensity=cooldown",
      ].join("\n")
    );
    expect(out).toMatchObject({ type: "Run", target: "PACE", lost: [] });
  });

  it("keeps metres apart from minutes, and writes hours and km", () => {
    expect(line({ duration: { type: "distance", value: 1.5, unit: "km" } })).toContain(" 1.5km ");
    expect(line({ duration: { type: "distance", value: 800, unit: "m" } })).toContain(" 800mtr ");
    expect(line({ duration: { type: "time", value: 90, unit: "min" } })).toContain(" 1h30m ");
  });

  it("sends watts on the bike", () => {
    const out = convert([stage({ type: "bike", intensity: { type: "customPower", min: 190, max: 230 } })], "cycling");
    expect(out).toMatchObject({ type: "Ride", target: "POWER", description: "- Bike 10m 190-230w intensity=active" });
  });

  it("sends zones as the athlete's own numbers", () => {
    expect(line({ intensity: { type: "powerZone", value: 2 } }, "cycling", { zones: { power: { base: 200 } } })).toContain("110-150w");
    expect(line({ intensity: { type: "paceZone", value: 2 } }, "running", { zones: { runPace: { base: 300 } } })).toContain("6:27-5:42/km Pace");
    // 114–133 bpm of a 170 bpm threshold
    expect(line({ intensity: { type: "heartRateZone", value: 2 } }, "running", { zones: { hr: { base: 190 } }, lthr: 170 })).toContain("67-78% LTHR");
  });

  it("closes the open end of the first and last zone", () => {
    const zones = { power: { base: 200 }, runPace: { base: 300 } };
    expect(line({ intensity: { type: "powerZone", value: 1 } }, "cycling", { zones })).toContain("88-110w");
    expect(line({ intensity: { type: "powerZone", value: 7 } }, "cycling", { zones })).toContain("300-345w");
    expect(line({ intensity: { type: "paceZone", value: 5 } }, "running", { zones })).toContain("4:57-4:12/km Pace");
  });

  it("says what is lost instead of guessing", () => {
    const heart = stage({ intensity: { type: "customHeartRate", min: 130, max: 145 } });
    expect(convert([heart]).lost).toEqual([{ stageId: heart.id, reason: "noHrBase" }]);
    expect(convert([heart], "running", { lthr: 170 }).lost).toEqual([]);
    const zone = stage({ intensity: { type: "powerZone", value: 2 } });
    expect(convert([zone], "cycling").lost).toEqual([{ stageId: zone.id, reason: "target" }]);
    const calories = stage({ duration: { type: "calories", value: 300, unit: "kcal" } });
    expect(convert([calories]).lost).toEqual([{ stageId: calories.id, reason: "duration" }]);
  });

  it("writes out a repeat that holds another repeat", () => {
    const inner = stage({ type: "repeat", repeatCount: 3, stages: [stage({ type: "interval" })] });
    const out = convert([stage({ type: "repeat", repeatCount: 2, stages: [inner, stage({ type: "recovery" })] })]);
    expect(out.description.match(/3x/g)).toHaveLength(2);
    expect(out.description.match(/Recovery/g)).toHaveLength(2);
  });

  it("leaves mixed targets to Intervals", () => {
    const out = convert(
      [stage({ intensity: { type: "customPower", min: 150, max: 160 } }), stage({ intensity: { type: "customHeartRate", min: 130, max: 145 } })],
      "cycling",
      { lthr: 170 }
    );
    expect(out.target).toBe("AUTO");
  });

  it("writes a swim by 100 m, with stroke and gear as text", () => {
    const swim = (over: Partial<WorkoutStage>) =>
      line({ type: "swim", duration: { type: "distance", value: 100, unit: "m" }, ...over }, "swimming", { zones: { swimPace: { base: 100 } } });
    expect(swim({ strokeType: "freestyle", intensity: { type: "targetPace", min: 1.4, max: 1.45 } })).toBe("- Swim 100mtr 1:45-1:40/100m Pace intensity=active");
    expect(swim({ intensity: { type: "paceZone", value: 2 } })).toContain("2:09-1:54/100m Pace");
    expect(swim({ strokeType: "butterfly", drillType: "kick", equipment: "fins", intensity: { type: "effortBased", value: 6 } })).toBe(
      "- Swim Butterfly Kick Fins RPE 6 100mtr intensity=active"
    );
  });

  it("writes strength as sets, by the lap button or by time", () => {
    const base = { exerciseId: "e", restSeconds: 90 };
    const out = toIntervalsWorkout({
      name: "Strength",
      type: "strength",
      stages: [],
      exercises: [
        { ...base, id: "2", order: 2, exerciseName: "Plank", sets: 2, reps: "45s", restSeconds: 0 },
        { ...base, id: "1", order: 1, exerciseName: "Barbell Squat", sets: 4, reps: "8-10", weight: "60" },
      ],
    });
    expect(out).toMatchObject({ type: "WeightTraining", lost: [] });
    expect(out.description).toBe(
      ["4x", "- Barbell Squat 8-10 reps 60 kg 1m press lap intensity=active", "- Rest 1m30s intensity=rest", "", "2x", "- Plank 45s intensity=active"].join("\n")
    );
  });
});

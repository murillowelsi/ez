import { describe, expect, it } from "vitest";
import { athleteRange, limitsInOrder, parseZoneValue, zoneRange } from "./zones";

describe("zones", () => {
  it("works out heart rate zones from the max", () => {
    const hr = { base: 190 };
    expect([1, 2, 3, 4, 5].map((z) => zoneRange("hr", hr, z))).toEqual([
      "< 114 bpm", "114–133 bpm", "133–152 bpm", "152–171 bpm", "> 171 bpm",
    ]);
    expect(zoneRange("hr", hr, 6)).toBeUndefined();
    expect(zoneRange("hr", undefined, 2)).toBeUndefined();
    expect(zoneRange("hr", {}, 2)).toBeUndefined();
  });

  it("shows paces fastest first, with zone 1 the slowest", () => {
    expect(zoneRange("runPace", { base: 300 }, 1)).toBe("> 6:27 /km");
    expect(zoneRange("runPace", { base: 300 }, 2)).toBe("5:42–6:27 /km");
    expect(zoneRange("runPace", { base: 300 }, 5)).toBe("< 4:57 /km");
  });

  it("prefers the limits set by hand", () => {
    expect(zoneRange("hr", { base: 190, limits: [120, 145, 160, 175] }, 2)).toBe("120–145 bpm");
  });

  it("has seven power zones", () => {
    expect(zoneRange("power", { base: 200 }, 7)).toBe("> 300 W");
  });

  it("checks the order of the limits, downwards for paces", () => {
    expect(limitsInOrder("hr", [110, 130, 150, 170])).toBe(true);
    expect(limitsInOrder("hr", [110, 130, 130, 170])).toBe(false);
    expect(limitsInOrder("runPace", [390, 340, 320, 300])).toBe(true);
    expect(limitsInOrder("runPace", [300, 340, 350, 360])).toBe(false);
  });

  it("reads typed values and refuses decimals as paces", () => {
    expect(parseZoneValue("runPace", "5:30")).toBe(330);
    expect(parseZoneValue("runPace", "5.30")).toBeUndefined();
    expect(parseZoneValue("hr", "185")).toBe(185);
    expect(parseZoneValue("hr", "18a")).toBeUndefined();
  });

  it("gives two athletes their own range for the same step", () => {
    const step = { type: "heartRateZone" as const, value: 2 };
    expect(athleteRange(step, "running", { hr: { base: 190 } })).toBe("114–133 bpm");
    expect(athleteRange(step, "running", { hr: { base: 200 }, runPace: { base: 300 } })).toBe("120–140 bpm · ≈ 5:42–6:27 /km");
    expect(athleteRange(step, "cycling", { hr: { base: 200 }, runPace: { base: 300 } })).toBe("120–140 bpm");
    expect(athleteRange(step, "running", null)).toBeUndefined();
  });

  it("uses bike power only on the bike and the right pace per sport", () => {
    const zones = { power: { base: 200 }, runPace: { base: 300 }, swimPace: { base: 100 } };
    expect(athleteRange({ type: "powerZone", value: 2 }, "cycling", zones)).toBe("110–150 W");
    expect(athleteRange({ type: "powerZone", value: 2 }, "running", zones)).toBeUndefined();
    expect(athleteRange({ type: "paceZone", value: 2 }, "running", zones)).toBe("5:42–6:27 /km");
    expect(athleteRange({ type: "paceZone", value: 2 }, "swimming", zones)).toBe("1:54–2:09 /100 m");
  });
});

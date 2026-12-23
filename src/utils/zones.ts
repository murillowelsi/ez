import type { WorkoutStage, WorkoutType } from "@/types/workout";
import { formatClock, paceSeconds, textToPace } from "@/utils/stageInput";

/** What each athlete's zones are measured in. Paces are kept in seconds per km (run) or per 100 m (swim). */
export type ZoneKind = "hr" | "runPace" | "power" | "swimPace";

export interface ZoneSetting {
  /** Max heart rate, threshold pace or FTP: the zones are worked out from it */
  base?: number;
  /** Where each zone ends (all but the last), when the coach set them by hand */
  limits?: number[];
}

export type AthleteZones = Partial<Record<ZoneKind, ZoneSetting>>;

interface ZoneRule {
  unit: string;
  /** End of each zone but the last, as a share of the base */
  shares: number[];
  /** Plausible base values, to catch typing mistakes */
  min: number;
  max: number;
  /** A faster pace is a smaller number, so its limits go down */
  pace?: boolean;
}

// Common starting points (share of max heart rate, Coggan for power, Friel for pace); the coach can change any limit
const PACE_SHARES = [1.29, 1.14, 1.06, 0.99];
export const ZONE_RULES: Record<ZoneKind, ZoneRule> = {
  hr: { unit: "bpm", shares: [0.6, 0.7, 0.8, 0.9], min: 100, max: 230 },
  runPace: { unit: "/km", shares: PACE_SHARES, min: 150, max: 720, pace: true },
  power: { unit: "W", shares: [0.55, 0.75, 0.9, 1.05, 1.2, 1.5], min: 40, max: 600 },
  swimPace: { unit: "/100 m", shares: PACE_SHARES, min: 50, max: 300, pace: true },
};
export const ZONE_KINDS = Object.keys(ZONE_RULES) as ZoneKind[];

export const zoneLimits = (kind: ZoneKind, setting: ZoneSetting | undefined): number[] | undefined =>
  setting?.limits ?? (setting?.base ? ZONE_RULES[kind].shares.map((share) => Math.round(setting.base! * share)) : undefined);

/** Each limit further than the one before: up, or down for paces */
export const limitsInOrder = (kind: ZoneKind, limits: number[]): boolean =>
  limits.every((v, i) => v > 0 && (i === 0 || (ZONE_RULES[kind].pace ? v < limits[i - 1] : v > limits[i - 1])));

export const zoneValueText = (kind: ZoneKind, value: number | undefined): string =>
  value === undefined ? "" : ZONE_RULES[kind].pace ? formatClock(value) : String(value);

/** "185" or, for paces, "5" and "5:30". Decimals are refused: 5.30 could be 5:18 or 5:30 */
export const parseZoneValue = (kind: ZoneKind, text: string): number | undefined => {
  if (!ZONE_RULES[kind].pace) return /^\d{1,3}$/.test(text.trim()) ? Number(text) : undefined;
  const pace = textToPace(text);
  return pace === undefined ? undefined : paceSeconds(pace);
};

/** "114–133 bpm", "> 171 bpm", "5:42–6:27 /km"; undefined when the athlete has no numbers for it */
export const zoneRange = (kind: ZoneKind, setting: ZoneSetting | undefined, zone: number): string | undefined => {
  const limits = zoneLimits(kind, setting);
  const { pace, unit } = ZONE_RULES[kind];
  if (!limits || !Number.isInteger(zone) || zone < 1 || zone > limits.length + 1) return undefined;
  const from = limits[zone - 2];
  const to = limits[zone - 1];
  const show = (v: number) => zoneValueText(kind, v);
  const [low, high] = pace ? [to, from] : [from, to];
  if (low === undefined) return `< ${show(high)} ${unit}`;
  if (high === undefined) return `> ${show(low)} ${unit}`;
  return `${show(low)}–${show(high)} ${unit}`;
};

/**
 * What a step's zone means for one athlete. A heart rate zone in a run also gets
 * the pace of the same zone, as a guide only.
 */
export const athleteRange = (
  intensity: WorkoutStage["intensity"] | undefined,
  sport: WorkoutType,
  zones: AthleteZones | null | undefined
): string | undefined => {
  if (!zones || intensity?.value === undefined) return undefined;
  const range = (kind: ZoneKind) => zoneRange(kind, zones[kind], intensity.value!);
  if (intensity.type === "heartRateZone") {
    const pace = sport === "running" ? range("runPace") : undefined;
    return [range("hr"), pace && `≈ ${pace}`].filter(Boolean).join(" · ") || undefined;
  }
  // The power on file is from the bike; running power is another scale
  if (intensity.type === "powerZone") return sport === "cycling" ? range("power") : undefined;
  if (intensity.type === "paceZone") return sport === "swimming" ? range("swimPace") : sport === "running" ? range("runPace") : undefined;
  return undefined;
};

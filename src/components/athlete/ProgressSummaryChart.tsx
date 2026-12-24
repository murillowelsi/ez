import { GlassTabs } from "@/components/liquid-glass";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { modalityAccent } from "@/utils/modalityColors";
import { distanceInKm } from "@/utils/activityFormat";
import {
  actualDurationSec,
  estimateWorkoutDistanceKm,
  estimateWorkoutDurationSec,
} from "@/utils/workoutDuration";
import type { WorkoutType } from "@/types/workout";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { addMonths, addWeeks, endOfMonth, endOfWeek, isWithinInterval, startOfMonth, startOfWeek, subMonths, subWeeks } from "date-fns";
import { useMemo, useState } from "react";
import { formatDate, type DateLanguage } from "@/lib/dates";
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type RangeKey = "4w" | "12w" | "1y";
export type MetricKey = "distance" | "time";

const SPORTS: WorkoutType[] = ["running", "cycling", "swimming", "strength"];

const distanceKm = (a: AssignmentWithWorkout): number => distanceInKm(a.activityData?.distance, a.workout.type);

const timeHours = (a: AssignmentWithWorkout): number => actualDurationSec(a) / 3600;

const plannedTimeHours = (a: AssignmentWithWorkout): number =>
  estimateWorkoutDurationSec(a.workout) / 3600;

const plannedDistanceKm = (a: AssignmentWithWorkout): number =>
  estimateWorkoutDistanceKm(a.workout);

interface Bucket {
  label: string;
  start: Date;
  end: Date;
  done: Record<WorkoutType, number>;
  planned: Record<WorkoutType, number>;
}

const buildBuckets = (range: RangeKey, language: DateLanguage): Bucket[] => {
  const now = new Date();
  if (range === "1y") {
    const start = startOfMonth(subMonths(now, 11));
    return Array.from({ length: 12 }, (_, i) => {
      const s = addMonths(start, i);
      return {
        label: formatDate(s, "month", language),
        start: s,
        end: endOfMonth(s),
        done: { running: 0, cycling: 0, swimming: 0, strength: 0 },
        planned: { running: 0, cycling: 0, swimming: 0, strength: 0 },
      };
    });
  }
  const weeks = range === "4w" ? 4 : 12;
  const start = startOfWeek(subWeeks(now, weeks - 1), { weekStartsOn: 1 });
  return Array.from({ length: weeks }, (_, i) => {
    const s = addWeeks(start, i);
    return {
      label: formatDate(s, "short", language),
      start: s,
      end: endOfWeek(s, { weekStartsOn: 1 }),
      done: { running: 0, cycling: 0, swimming: 0, strength: 0 },
      planned: { running: 0, cycling: 0, swimming: 0, strength: 0 },
    };
  });
};

export const ProgressSummaryChart = ({
  assignments,
  fill,
  metric: givenMetric,
  header,
}: {
  assignments: AssignmentWithWorkout[];
  /** Take the height of the parent, with both switches on the title's line (coach, desktop) */
  fill?: boolean;
  /** Set together with `header`, which then replaces the title and the switch of this card */
  metric?: MetricKey;
  header?: React.ReactNode;
}) => {
  const { t, language } = useLanguage();
  const tp = t.athlete.profile;
  const [range, setRange] = useState<RangeKey>("12w");
  const [ownMetric, setMetric] = useState<MetricKey>("time");
  const metric = givenMetric ?? ownMetric;

  const data = useMemo(() => {
    const buckets = buildBuckets(range, language);
    for (const a of assignments) {
      const plannedDate = a.scheduledDate;
      const plannedBucket = buckets.find((b) =>
        isWithinInterval(plannedDate, { start: b.start, end: b.end }),
      );
      if (plannedBucket) {
        const plannedValue =
          metric === "distance" ? plannedDistanceKm(a) : plannedTimeHours(a);
        if (plannedValue)
          plannedBucket.planned[a.workout.type as WorkoutType] += plannedValue;
      }
      if (a.completedAt) {
        const doneBucket = buckets.find((b) =>
          isWithinInterval(a.completedAt!, { start: b.start, end: b.end }),
        );
        if (doneBucket) {
          const doneValue = metric === "distance" ? distanceKm(a) : timeHours(a);
          if (doneValue) doneBucket.done[a.workout.type as WorkoutType] += doneValue;
        }
      }
    }
    return buckets.map((b) => ({
      label: b.label,
      rangeLabel:
        range === "1y"
          ? formatDate(b.start, "monthYear", language)
          : `${formatDate(b.start, "short", language)} – ${formatDate(b.end, "short", language)}`,
      planned:
        b.planned.running + b.planned.cycling + b.planned.swimming + b.planned.strength,
      planned_running: b.planned.running,
      planned_cycling: b.planned.cycling,
      planned_swimming: b.planned.swimming,
      planned_strength: b.planned.strength,
      done_running: b.done.running,
      done_cycling: b.done.cycling,
      done_swimming: b.done.swimming,
      done_strength: b.done.strength,
    }));
  }, [assignments, range, metric]);

  const hasAnyData = useMemo(
    () =>
      data.some(
        (d) =>
          d.planned > 0 ||
          d.done_running > 0 ||
          d.done_cycling > 0 ||
          d.done_swimming > 0 ||
          d.done_strength > 0,
      ),
    [data],
  );

  const unit = metric === "distance" ? "km" : "h";
  const sportsForMetric: WorkoutType[] =
    metric === "distance" ? ["running", "cycling", "swimming"] : SPORTS;

  const metricSwitch = (
    <SegmentedControl
      value={metric}
      onChange={setMetric}
      fullWidth={!fill}
      options={[
        { value: "time" as MetricKey, label: tp.metrics.time },
        { value: "distance" as MetricKey, label: tp.metrics.distance },
      ]}
    />
  );

  return (
    <Card className={cn(fill && "h-full min-h-0")}>
      <CardContent className={cn("p-4", fill ? "flex h-full min-h-0 flex-col gap-3" : "space-y-4")}>
        {header}
        <div className="flex items-center justify-between flex-wrap gap-2">
          {!header && <h3 className={cn("font-display font-bold", fill && "mr-auto")}>{tp.progressSummary}</h3>}
          {fill && metricSwitch}
          <SegmentedControl
            value={range}
            onChange={setRange}
            fullWidth={!!header}
            options={[
              { value: "4w" as RangeKey, label: tp.ranges.fourWeeks },
              { value: "12w" as RangeKey, label: tp.ranges.twelveWeeks },
              { value: "1y" as RangeKey, label: tp.ranges.oneYear },
            ]}
          />
        </div>

        {!fill && !header && metricSwitch}

        {hasAnyData ? (
          <>
            <div className={cn("-mx-2", fill ? "min-h-0 flex-1" : "h-56")}>
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={data} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
                  <XAxis
                    dataKey="label"
                    tick={{ fontSize: 10 }}
                    interval="preserveStartEnd"
                    className="text-muted-foreground"
                  />
                  <YAxis
                    tick={{ fontSize: 10 }}
                    width={44}
                    // Unit on every tick so the axis reads without a legend
                    tickFormatter={(v: number) => `${v >= 10 || Number.isInteger(v) ? v.toFixed(0) : v.toFixed(1)}${unit}`}
                    className="text-muted-foreground"
                  />
                  <Tooltip
                    cursor={{ fill: "hsl(var(--muted) / 0.4)" }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const d = payload[0].payload as {
                        rangeLabel: string;
                        planned: number;
                      } & Record<string, number | string>;
                      const rows = sportsForMetric
                        .map((s) => ({
                          sport: s,
                          planned: (d[`planned_${s}`] as number) ?? 0,
                          done: (d[`done_${s}`] as number) ?? 0,
                        }))
                        .filter((r) => r.planned > 0 || r.done > 0);
                      const totalDone = rows.reduce((acc, r) => acc + r.done, 0);
                      const totalPlanned = rows.reduce((acc, r) => acc + r.planned, 0);
                      return (
                        <div
                          className="rounded-lg border bg-background text-xs shadow-md"
                          style={{
                            borderColor: "hsl(var(--border))",
                            padding: "8px 10px",
                            minWidth: 180,
                          }}
                        >
                          <div className="font-semibold mb-1.5">{d.rangeLabel}</div>
                          <div className="grid grid-cols-[auto_1fr_auto] gap-x-3 gap-y-1 items-center">
                            <div />
                            <div className="text-[10px] uppercase tracking-wide text-muted-foreground text-right">
                              {tp.stats.planned}
                            </div>
                            <div className="text-[10px] uppercase tracking-wide text-muted-foreground text-right">
                              {tp.stats.done}
                            </div>
                            {rows.map((r) => (
                              <div key={r.sport} className="contents">
                                <div className="flex items-center gap-1.5">
                                  <span
                                    className="h-2 w-2 rounded-sm"
                                    style={{ backgroundColor: modalityAccent(r.sport) }}
                                  />
                                  <span>{tp.modalities[r.sport]}</span>
                                </div>
                                <div className="text-right tabular-nums text-muted-foreground">
                                  {r.planned.toFixed(1)} {unit}
                                </div>
                                <div className="text-right tabular-nums font-semibold">
                                  {r.done.toFixed(1)} {unit}
                                </div>
                              </div>
                            ))}
                            {rows.length > 1 && (
                              <>
                                <div className="border-t border-border/60 pt-1 mt-0.5 font-semibold">
                                  {tp.stats.total}
                                </div>
                                <div className="border-t border-border/60 pt-1 mt-0.5 text-right tabular-nums text-muted-foreground">
                                  {totalPlanned.toFixed(1)} {unit}
                                </div>
                                <div className="border-t border-border/60 pt-1 mt-0.5 text-right tabular-nums font-semibold">
                                  {totalDone.toFixed(1)} {unit}
                                </div>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    dataKey="planned"
                    stackId="planned"
                    fill="hsl(var(--muted-foreground) / 0.35)"
                    radius={[2, 2, 0, 0]}
                  />
                  {sportsForMetric.map((s, i) => (
                    <Bar
                      key={s}
                      dataKey={`done_${s}`}
                      stackId="done"
                      fill={modalityAccent(s)}
                      radius={i === sportsForMetric.length - 1 ? [2, 2, 0, 0] : 0}
                    />
                  ))}
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-2 text-xs">
              <div className="flex items-center gap-1.5">
                <span
                  className="h-2.5 w-2.5 rounded-sm"
                  style={{ backgroundColor: "hsl(var(--muted-foreground) / 0.35)" }}
                />
                <span className="text-muted-foreground">{tp.stats.planned}</span>
              </div>
              {sportsForMetric.filter((s) => data.some((d) => d[`done_${s}`] > 0)).map((s) => (
                <div key={s} className="flex items-center gap-1.5">
                  <span
                    className="h-2.5 w-2.5 rounded-sm"
                    style={{ backgroundColor: modalityAccent(s) }}
                  />
                  <span className="text-muted-foreground">{tp.modalities[s]}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="text-sm text-muted-foreground italic py-4 text-center">{tp.noActivity}</p>
        )}
      </CardContent>
    </Card>
  );
};

function SegmentedControl({
  value,
  onChange,
  options,
  fullWidth,
}: {
  value: string;
  onChange: (v: never) => void;
  options: { value: string; label: string }[];
  fullWidth?: boolean;
}) {
  return (
    <GlassTabs
      aria-label={options.map((o) => o.label).join(" / ")}
      size="sm"
      value={value}
      onValueChange={(v) => onChange(v as never)}
      options={options}
      className={cn(fullWidth && "!flex w-full [&>:not(canvas):not(svg)]:flex-1")}
    />
  );
}

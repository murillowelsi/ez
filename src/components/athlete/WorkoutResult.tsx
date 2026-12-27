import { SessionResults } from "@/components/workout/SessionResults";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { formatDistance, formatHeartRate, formatPace, formatSpeed, formatTimeShort } from "@/utils/activityFormat";
import { measuredStageTimes } from "@/utils/stageResults";
import { computeStrengthVolume, countWorkingSets } from "@/utils/strengthStats";
import type { ReactNode } from "react";

const METRIC_COLUMNS = ["", "grid-cols-1", "grid-cols-2", "grid-cols-3", "grid-cols-2 sm:grid-cols-4", "grid-cols-2 sm:grid-cols-5"];

interface Props {
  assignment: AssignmentWithWorkout;
  /** The athlete's other workouts, to flag personal records */
  history: AssignmentWithWorkout[];
  /** Coach: whose workout it is, and when (the athlete's page says it in its header) */
  athlete?: { name: string; avatar: ReactNode };
}

/** What a finished workout came to: numbers, effort and note, sets. The athlete's workout page and the coach's view of it. */
export function WorkoutResult({ assignment, history, athlete }: Props) {
  const { t, language } = useLanguage();
  const ta = t.athlete.activity;
  const { workout, activityData: data } = assignment;
  const type = workout.type;
  const isStrength = type === "strength";
  const isCycle = type === "cycling";
  const finishedAt = assignment.completedAt || assignment.scheduledDate;

  const { sets, volume } = computeStrengthVolume(assignment.progressData);
  const plannedSets = countWorkingSets(assignment.progressData);
  // Only what was recorded: an empty tile says nothing
  const metrics = (isStrength
    ? [
        assignment.totalTime != null && { label: ta.metrics.totalTime, value: formatTimeShort(assignment.totalTime) },
        plannedSets > 0 && { label: ta.metrics.sets, value: `${sets}/${plannedSets}` },
        volume > 0 && { label: ta.metrics.volume, value: `${Math.round(volume).toLocaleString(language === "pt" ? "pt-BR" : "en")} kg` },
      ]
    : [
        data?.distance != null && { label: ta.metrics.distance, value: formatDistance(data.distance, type) },
        data?.elapsedTime != null && { label: ta.metrics.time, value: formatTimeShort(data.elapsedTime) },
        isCycle
          ? data?.avgSpeed != null && { label: ta.metrics.avgSpeed, value: formatSpeed(data.avgSpeed) }
          : data?.avgPace != null && { label: ta.metrics.avgPace, value: formatPace(data.avgPace, type) },
        data?.avgHeartRate != null && { label: ta.metrics.avgHr, value: formatHeartRate(data.avgHeartRate) },
        isCycle && data?.avgPower != null && { label: ta.metrics.avgPower, value: `${Math.round(data.avgPower)} W` },
      ]
  ).filter((m) => !!m);

  const stageTimes = isStrength ? [] : measuredStageTimes(assignment);
  const hasResults = isStrength || assignment.rpe !== undefined || !!assignment.athleteNotes || assignment.skipped;

  return (
    <div className="space-y-3">
      {(athlete || metrics.length > 0) && <Card className="space-y-5 p-5">
        {athlete && (
          <div className="flex items-center gap-3">
            {athlete.avatar}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold">{athlete.name}</p>
              <p className="truncate text-[13px] text-muted-foreground first-letter:uppercase">
                {[
                  formatDate(finishedAt, "weekdayShort", language),
                  assignment.completedAt ? formatDate(finishedAt, "time", language) : null,
                  assignment.selfLogged ? ta.extra : null,
                ].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>
        )}

        {metrics.length > 0 && (
          <dl className={cn("grid gap-x-4 gap-y-4", METRIC_COLUMNS[metrics.length])}>
            {metrics.map((m) => (
              <div key={m.label} className="max-sm:nth-5:col-span-2 flex min-w-0 flex-col-reverse justify-end gap-1">
                <dt className="text-[13px] leading-tight text-muted-foreground">{m.label}</dt>
                <dd className="font-display text-2xl font-extrabold leading-none tracking-tight whitespace-nowrap tabular-nums">
                  {m.value.split(" ")[0]}
                  {m.value.includes(" ") && <span className="ml-1 text-sm leading-none font-semibold tracking-normal text-muted-foreground">{m.value.slice(m.value.indexOf(" ") + 1)}</span>}
                </dd>
              </div>
            ))}
          </dl>
        )}
        {data?.device && <p className="text-[13px] text-muted-foreground">{ta.fromDevice.replace("{{device}}", data.device)}</p>}
      </Card>}

      {hasResults && <SessionResults assignment={assignment} history={history} hideStats showMissingFeedback={!!athlete} />}

      {stageTimes.length > 0 && (
        <Card className="px-5 py-1.5">
          <h2 className="sr-only">{ta.stages}</h2>
          <ul className="divide-y divide-border/60">
            {stageTimes.map((s) => {
              const stage = workout.stages[s.stageIndex];
              return (
                <li key={s.stageIndex} className="flex items-center justify-between gap-3 py-3 text-[15px]">
                  <span>{t.workoutMeta.stages[stage.type] ?? stage.type}</span>
                  <span className="font-semibold tabular-nums">{formatTimeShort(s.time)}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}

import { GlassSurface } from "@/components/glass/GlassSurface";
import { SportIcon } from "@/components/icons/sport-icons";
import { sportKey } from "@/components/timeline/sport";
import { Badge } from "@/components/ui/badge";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDate } from "@/lib/dates";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { buildWorkoutSummary } from "@/utils/buildWorkoutSummary";
import { workoutCardModel } from "@/utils/workoutSummaryStats";
import { Trophy } from "lucide-react";
import { Link } from "react-router-dom";

/** Finished workouts in one card, a row each: sport, name, date and the number that tells the story */
export function ActivityList({ items, allAssignments }: { items: AssignmentWithWorkout[]; allAssignments: AssignmentWithWorkout[] }) {
  return (
    <GlassSurface>
      <ul className="py-1.5">
        {items.map((a) => <ActivityRow key={a.id} assignment={a} allAssignments={allAssignments} />)}
      </ul>
    </GlassSurface>
  );
}

function ActivityRow({ assignment, allAssignments }: { assignment: AssignmentWithWorkout; allAssignments: AssignmentWithWorkout[] }) {
  const { t, language } = useLanguage();
  const { type, name } = assignment.workout;
  const sport = `--sport-${sportKey(type)}`;
  const summary = buildWorkoutSummary(assignment, allAssignments);
  const { hero, secondary } = workoutCardModel(summary, t.timeline.summary, language === "pt" ? "pt-BR" : "en");
  const partial = assignment.completionPercentage !== undefined && assignment.completionPercentage < 100;
  const records = summary.records ?? 0;
  // Volume says more than the set count about a strength session; the other sports show their time
  const second = secondary.find((m) => m.key === "volume") ?? secondary[0];

  return (
    <li>
      <Link
        to={`/athlete/workout/${assignment.id}`}
        state={{ back: true }}
        className="flex items-center gap-3 px-4 py-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
      >
        <span
          role="img"
          aria-label={t.workoutMeta.types[type] ?? type}
          className="grid size-11 shrink-0 place-items-center rounded-xl"
          style={{ backgroundColor: `hsl(var(${sport}) / 0.14)`, color: `hsl(var(${sport}))` }}
        >
          <SportIcon type={type} className="h-[26px] w-[26px]" aria-hidden />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-[15px] font-semibold">
            <span className="truncate">{name}</span>
            {assignment.selfLogged && (
              <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px] font-medium">{t.athlete.home.extra}</Badge>
            )}
          </span>
          <span className="flex items-baseline gap-2 text-[13px] text-muted-foreground">
            <span className="truncate">{formatDate(assignment.completedAt || assignment.scheduledDate, "short", language)}</span>
            {records > 0 ? (
              <span className="flex shrink-0 items-center gap-1 text-xs font-bold text-primary-ink">
                <Trophy className="h-3 w-3" aria-hidden />
                {records > 1 ? `${records} PR` : "PR"}
              </span>
            ) : partial ? (
              <span className="shrink-0 text-xs font-bold text-warning-ink">{assignment.completionPercentage}%</span>
            ) : null}
            {/* On the second line, so the name gets the whole width of the first */}
            <span className="ml-auto shrink-0 tabular-nums">
              {second && <>{second.value}{second.unit && ` ${second.unit}`} · </>}
              {hero && <b className="text-[15px] font-bold text-foreground">{hero.value}{hero.unit && ` ${hero.unit}`}</b>}
            </span>
          </span>
        </span>
      </Link>
    </li>
  );
}

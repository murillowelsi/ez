import { CardHeading } from "@/components/glass/CardHeading";
import { GlassSurface } from "@/components/glass/GlassSurface";
import type { CSSProperties } from "react";
import type { Workout } from "@/types/workout";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDate } from "@/lib/dates";
import { SportIcon } from "@/components/icons/sport-icons";
import { sportKey } from "@/components/timeline/sport";
import { PlanViz } from "@/components/timeline/workout-viz/PlanViz";
import { workoutTotals } from "@/components/athlete/workoutTotals";

/**
 * The planned workout in the feed card language (docs/design/workout-screens §2.1):
 * sport + date, name, only the totals that can be summed, the step chart and the
 * coach's note. No completion control here: that is the bottom bar's job.
 */
export function WorkoutPlanCard({ workout, date }: { workout: Workout; date?: Date }) {
  const { t, language } = useLanguage();
  const tw = t.athlete.workoutView;
  const sport = sportKey(workout.type);
  const locale = language === "pt" ? "pt-BR" : "en";

  const totals = workoutTotals(workout, t, locale);

  const style: CSSProperties = {
    backgroundImage: `radial-gradient(130% 100% at 100% 0%, hsl(var(--sport-${sport}) / var(--wc-glow)) 0%, transparent 58%)`,
    borderColor: `hsl(var(--sport-${sport}) / 0.35)`,
  };
  const stepCount = workout.stages?.length ?? 0;

  return (
    <GlassSurface style={style} className="p-5 [--wc-glow:0.14] dark:[--wc-glow:0.30]">
      <CardHeading
        accent={`--sport-${sport}`}
        icon={<SportIcon type={workout.type} aria-hidden />}
        label={t.workoutMeta.types[workout.type] ?? workout.type}
        right={date && formatDate(date, "weekdayShort", language)}
        title={workout.name}
        titleAs="h1"
      />

      {totals.length > 0 && (
        <dl className="mt-3 flex gap-5">
          {totals.map((x) => (
            <div key={x.label} className="min-w-0">
              <dt className="text-xs font-semibold text-muted-foreground">{x.label}</dt>
              <dd className="font-display text-lg font-extrabold tabular-nums">{x.value}</dd>
            </div>
          ))}
        </dl>
      )}

      <PlanViz
        workout={workout}
        label={tw.stagesChart.replace("{{n}}", String(stepCount))}
        className="mt-4"
      />

      {workout.notes?.trim() && (
        <div className="mt-4 rounded-xl bg-foreground/4 px-3 py-2.5">
          <p className="text-xs font-semibold text-muted-foreground">{tw.fromCoach}</p>
          <p className="mt-0.5 text-sm whitespace-pre-wrap">{workout.notes}</p>
        </div>
      )}
    </GlassSurface>
  );
}

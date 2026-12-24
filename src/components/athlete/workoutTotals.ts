import { planTotals } from "@/components/timeline/workout-viz/planModel";
import type { TranslationsType } from "@/contexts/LanguageContext";
import { formatTotalTime } from "@/hooks/useAthleteStats";
import type { Workout } from "@/types/workout";

/** The numbers of a planned workout; only what can be summed */
export function workoutTotals(workout: Workout, t: TranslationsType, locale: string) {
  const tw = t.athlete.workoutView;
  const totals: { label: string; value: string }[] = [];
  if (workout.type === "strength") {
    const exercises = workout.exercises ?? [];
    totals.push({ label: tw.exercisesSection, value: String(exercises.length) });
    const sets = exercises.reduce((n, we) => n + (Number(we.sets) || 0), 0);
    if (sets > 0) totals.push({ label: t.athlete.session.summary.sets, value: String(sets) });
  } else {
    const p = planTotals(workout);
    if (p.seconds) totals.push({ label: tw.duration, value: `~${formatTotalTime(p.seconds)}` });
    if (p.km)
      totals.push({
        label: t.timeline.summary.distance,
        value:
          workout.type === "swimming"
            ? `${Math.round(p.km * 1000).toLocaleString(locale)} m`
            : `${p.km.toLocaleString(locale, { maximumFractionDigits: 1 })} km`,
      });
    if (p.zones) totals.push({ label: tw.intensity, value: p.zones[0] === p.zones[1] ? `Z${p.zones[0]}` : `Z${p.zones[0]} → Z${p.zones[1]}` });
  }
  return totals;
}

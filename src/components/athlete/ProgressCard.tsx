import { ProgressSummaryChart, type MetricKey } from "@/components/athlete/ProgressSummaryChart";
import { StrengthProgressChart } from "@/components/athlete/StrengthProgressChart";
import { GlassTabs } from "@/components/liquid-glass";
import { useLanguage } from "@/contexts/LanguageContext";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { useState } from "react";

type View = MetricKey | "strength";

/** The athlete's charts in one card that fits the screen: time, distance or the weights lifted */
export function ProgressCard({ assignments }: { assignments: AssignmentWithWorkout[] }) {
  const { t } = useLanguage();
  const tp = t.athlete.profile;
  const [view, setView] = useState<View>("time");
  const header = (
    <GlassTabs
      aria-label={tp.progressSummary}
      size="md"
      value={view}
      onValueChange={(v) => setView(v as View)}
      options={(["time", "distance", "strength"] as const).map((value) => ({ value, label: tp.metrics[value] }))}
      className="!flex w-full [&>:not(canvas):not(svg)]:flex-1"
    />
  );

  return view === "strength"
    ? <StrengthProgressChart assignments={assignments} header={header} />
    : <ProgressSummaryChart assignments={assignments} metric={view} header={header} />;
}

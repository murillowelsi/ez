import { Button } from "@/components/ui/button";
import { useLanguage } from "@/contexts/LanguageContext";
import type { StageDuration, WorkoutStage } from "@/types/workout";
import { clockReadings, exactDuration } from "@/utils/stageInput";
import { formatSpan } from "@/utils/workoutLibrary";

/** "1.3 min" is 1 min 18 s, but coaches type it for 1:30: says so and fixes it in one tap */
export function TimeHint({ stage, onFix }: { stage: WorkoutStage; onFix: (duration: StageDuration) => void }) {
  const { t, language } = useLanguage();
  const readings = clockReadings(stage);
  if (!readings.length) return null;
  const value = stage.duration.value!;
  return (
    <div role="status" className="flex flex-wrap items-center gap-2 pt-2">
      <p className="min-w-0 text-sm text-muted-foreground">
        {t.admin.workoutEditor.timeHint
          .replace("{{typed}}", value.toLocaleString(language === "pt" ? "pt-BR" : "en"))
          .replace("{{real}}", formatSpan(value * 60))}
      </p>
      {readings.map((seconds) => (
        <Button key={seconds} type="button" size="sm" variant="outline" onClick={() => onFix(exactDuration(seconds))}>
          {formatSpan(seconds)}
        </Button>
      ))}
    </div>
  );
}

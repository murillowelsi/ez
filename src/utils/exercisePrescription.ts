import type { TranslationsType } from "@/contexts/LanguageContext";
import type { WorkoutExercise } from "@/types/exercise";
import { formatHold, parseTimedReps } from "@/utils/timedReps";

export const REP_RANGE = /^\s*\d+(\s*(-|–|to|a|até)\s*\d+)?\s*$/i;
export const formatPrescription = (we: WorkoutExercise, t: TranslationsType) => {
  const reps = (we.reps || "10").trim();
  const hold = parseTimedReps(reps);
  const repsText = hold
    ? formatHold(hold)
    : REP_RANGE.test(reps) ? `${reps.replace(/\s*(-|–|to|a|até)\s*/i, "–")} reps` : reps;
  const parts = [`${we.sets} × ${repsText}`];
  // Coach's suggested load: "20" → "20 kg", free text ("peso corporal") as written
  if (we.weight?.trim()) parts.push(/^\d+([.,]\d+)?$/.test(we.weight.trim()) ? `${we.weight.trim()} kg` : we.weight.trim());
  if (we.restSeconds > 0) parts.push(`${we.restSeconds}s ${String(t.athlete.session.rest).toLowerCase()}`);
  return parts.join(" · ");
};

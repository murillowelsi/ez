import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { updateAssignmentActivityData } from "@/services/workoutAssignmentsService";
import type { ActivityData } from "@/types/workoutAssignment";
import type { WorkoutType } from "@/types/workout";
import { Loader2 } from "lucide-react";
import { useEffect, useState } from "react";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useLanguage } from "@/contexts/LanguageContext";
import { pacePer100m, pacePerKm, swimDistanceMeters } from "@/utils/activityFormat";
import { formatDuration, normalizeDurationInput, parseDuration } from "@/utils/durationInput";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignmentId: string;
  workoutType: WorkoutType;
  initial?: ActivityData;
  onSaved?: (next: ActivityData) => void;
}

const timeToString = (sec?: number) => (!sec && sec !== 0 ? "" : formatDuration(sec));

// Strict h:mm:ss / m:ss (see utils/durationInput): a typo never becomes hours
const stringToTime = (str: string): number | undefined => parseDuration(str);

const formatPaceMSS = (sec: number) => {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
};

const EditActivitySheet = ({ open, onOpenChange, assignmentId, workoutType, initial, onSaved }: Props) => {
  const { t } = useLanguage();
  const ta = t.athlete.activity;
  const { toast } = useToast();

  const [distance, setDistance] = useState("");
  const [elapsed, setElapsed] = useState("");
  const [hr, setHr] = useState("");
  const [power, setPower] = useState("");
  const [saving, setSaving] = useState(false);

  const isSwim = workoutType === "swimming";
  const isCycle = workoutType === "cycling";

  useEffect(() => {
    if (open) {
      setDistance(
        initial?.distance != null
          ? isSwim
            ? String(swimDistanceMeters(initial.distance) ?? "")
            : String(initial.distance)
          : ""
      );
      setElapsed(timeToString(initial?.elapsedTime));
      setHr(initial?.avgHeartRate != null ? String(initial.avgHeartRate) : "");
      setPower(initial?.avgPower != null ? String(initial.avgPower) : "");
    }
  }, [open, initial, isSwim]);

  const distNum = parseFloat(distance.replace(",", "."));
  const elapsedSec = stringToTime(elapsed);
  const elapsedInvalid = !!elapsed.trim() && elapsedSec === undefined;
  // Stored as typed: metres for swimming, km otherwise
  const storedDistance = isNaN(distNum) ? undefined : distNum;

  const derivedSpeed =
    elapsedSec && storedDistance && storedDistance > 0 ? (storedDistance / elapsedSec) * 3600 : undefined;
  const derivedPace =
    elapsedSec && storedDistance
      ? isSwim
        ? pacePer100m(elapsedSec, storedDistance)
        : pacePerKm(elapsedSec, storedDistance)
      : undefined;

  const handleSave = async () => {
    // Don't save (and drop the stored time) while the field holds an invalid time
    if (elapsedInvalid) return;
    setSaving(true);
    try {
      const next: ActivityData = {
        ...(initial ?? {}),
        distance: storedDistance,
        elapsedTime: elapsedSec,
        avgPace: !isCycle ? derivedPace : undefined,
        avgSpeed: isCycle ? derivedSpeed : undefined,
        avgHeartRate: hr.trim() ? parseFloat(hr) : undefined,
        avgPower: isCycle && power.trim() ? parseFloat(power) : undefined,
      };
      Object.keys(next).forEach((k) => {
        if ((next as Record<string, unknown>)[k] === undefined) delete (next as Record<string, unknown>)[k];
      });
      await updateAssignmentActivityData(assignmentId, next);
      toast({ title: ta.updated });
      onSaved?.(next);
      onOpenChange(false);
    } catch (e) {
      console.error(e);
      toast({ title: ta.saveFailed, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const formContent = (
    <div className="space-y-5">
      <div className="space-y-2">
        <Label>{ta.metrics.distance} {isSwim ? "(m)" : "(km)"}</Label>
        <Input value={distance} onChange={(e) => setDistance(e.target.value)} inputMode="decimal" />
      </div>
      <div className="space-y-2">
        <Label>{ta.metrics.time} (h:mm:ss)</Label>
        <Input
          value={elapsed}
          onChange={(e) => setElapsed(e.target.value)}
          onBlur={() => setElapsed((v) => normalizeDurationInput(v))}
          placeholder="0:00"
          aria-invalid={elapsedInvalid}
          aria-describedby={elapsedInvalid ? "edit-elapsed-error" : undefined}
        />
        {elapsedInvalid && (
          <p id="edit-elapsed-error" className="text-xs text-destructive-ink">
            {t.athlete.workoutView.elapsedTimeInvalid}
          </p>
        )}
      </div>

      {(derivedPace !== undefined || derivedSpeed !== undefined) && (
        <div className="rounded-xl bg-muted/40 p-3 flex items-center gap-3">
          <span className="text-xs uppercase tracking-wider font-semibold text-muted-foreground">
            {isCycle ? ta.metrics.avgSpeed : ta.metrics.avgPace}
          </span>
          <span className="ml-auto font-display font-bold tabular-nums">
            {isCycle
              ? `${derivedSpeed?.toFixed(1).replace(".", ",")} km/h`
              : `${formatPaceMSS(derivedPace ?? 0)} ${isSwim ? "/100m" : "/km"}`}
          </span>
        </div>
      )}

      <div className="space-y-2">
        <Label>{ta.metrics.avgHr} (bpm)</Label>
        <Input value={hr} onChange={(e) => setHr(e.target.value)} inputMode="numeric" />
      </div>

      {isCycle && (
        <div className="space-y-2">
          <Label>{ta.metrics.avgPower} (W)</Label>
          <Input value={power} onChange={(e) => setPower(e.target.value)} inputMode="numeric" />
        </div>
      )}

      <div className="flex flex-col gap-2 pt-2">
        <Button onClick={handleSave} disabled={saving} className="w-full">
          {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
          {ta.save}
        </Button>
        <Button variant="outline" className="w-full" onClick={() => onOpenChange(false)}>
          {t.athlete.events.cancel}
        </Button>
      </div>
    </div>
  );

  return (
    <ResponsiveModal
      className="w-[min(34rem,calc(100%-2rem))] min-w-0"
      open={open}
      onOpenChange={onOpenChange}
      title={ta.edit}
    >
      {formContent}
    </ResponsiveModal>
  );
};

export default EditActivitySheet;

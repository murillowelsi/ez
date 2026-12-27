import { EffortPicker } from "@/components/athlete/EffortPicker";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ModalActions } from "@/components/ui/modal-actions";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Textarea } from "@/components/ui/textarea";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { saveEnduranceResult } from "@/services/workoutAssignmentsService";
import type { ActivityData, AssignmentWithWorkout } from "@/types/workoutAssignment";
import { formatPace, formatSpeed, pacePer100m, pacePerKm, swimDistanceMeters } from "@/utils/activityFormat";
import { formatDuration, nextDurationInput, normalizeDurationInput, parseDuration, type DurationInputMode } from "@/utils/durationInput";
import { Loader2 } from "lucide-react";
import { useEffect, useRef, useState, type ComponentProps } from "react";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  assignment: AssignmentWithWorkout;
  onSaved: (result: Pick<AssignmentWithWorkout, "completedAt" | "activityData" | "rpe" | "athleteNotes">) => void;
}

const toNumber = (text: string) => {
  const n = parseFloat(text.replace(",", "."));
  return n > 0 ? n : undefined;
};

const Field = ({ id, label, ...props }: ComponentProps<typeof Input> & { id: string; label: string }) => (
  <div className="min-w-0 space-y-1.5">
    <Label htmlFor={id}>{label}</Label>
    <Input id={id} autoComplete="off" {...props} />
  </div>
);

/** Finishes a run, ride or swim, and corrects it later: the same few fields, none required */
const FinishWorkoutSheet = ({ open, onOpenChange, assignment, onSaved }: Props) => {
  const { t } = useLanguage();
  const tw = t.athlete.workoutView;
  const ta = t.athlete.activity;
  const ts = t.athlete.session.summary;
  const { toast } = useToast();
  const type = assignment.workout.type;
  const isSwim = type === "swimming";
  const isCycle = type === "cycling";
  const editing = !!assignment.completedAt;

  const [form, setForm] = useState({ time: "", distance: "", hr: "", power: "", notes: "" });
  const [rpe, setRpe] = useState<number | undefined>();
  const [saving, setSaving] = useState(false);
  // How the time field groups digits (see nextDurationInput)
  const timeMode = useRef<DurationInputMode>("auto");
  const set = (field: keyof typeof form) => (e: { target: { value: string } }) => setForm((f) => ({ ...f, [field]: e.target.value }));

  useEffect(() => {
    if (!open) return;
    const d = assignment.activityData;
    const distance = isSwim && d?.distance != null ? swimDistanceMeters(d.distance) : d?.distance;
    timeMode.current = "auto";
    setForm({
      time: d?.elapsedTime ? formatDuration(d.elapsedTime) : "",
      distance: distance != null ? String(distance) : "",
      hr: d?.avgHeartRate != null ? String(d.avgHeartRate) : "",
      power: d?.avgPower != null ? String(d.avgPower) : "",
      notes: assignment.athleteNotes ?? "",
    });
    setRpe(assignment.rpe);
    // Only what was saved when it opens; typing must not be overwritten
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const elapsedTime = parseDuration(form.time) || undefined;
  const timeInvalid = !!form.time.trim() && parseDuration(form.time) === undefined;
  const distance = toNumber(form.distance);
  const both = elapsedTime && distance;
  const avgSpeed = isCycle && both ? (distance / elapsedTime) * 3600 : undefined;
  const avgPace = !isCycle && both ? (isSwim ? pacePer100m(elapsedTime, distance) : pacePerKm(elapsedTime, distance)) : undefined;

  const handleSave = async () => {
    // A typo must never be saved as "no time"
    if (timeInvalid) {
      document.getElementById("finish-time")?.focus();
      return;
    }
    setSaving(true);
    try {
      const before = assignment.activityData;
      const activityData: ActivityData = {
        ...(before?.stageTimes ? { stageTimes: before.stageTimes } : {}),
        ...(before?.device ? { device: before.device } : {}),
        elapsedTime,
        distance,
        avgHeartRate: toNumber(form.hr),
        // Worked out from time and distance; a pace typed in the past stays while one of them is missing
        ...(isCycle ? { avgSpeed: avgSpeed ?? before?.avgSpeed, avgPower: toNumber(form.power) } : { avgPace: avgPace ?? before?.avgPace }),
      };
      const athleteNotes = form.notes.trim() || undefined;
      await saveEnduranceResult(assignment.id, { activityData, rpe, athleteNotes }, !editing);
      onSaved({ completedAt: assignment.completedAt ?? new Date(), activityData, rpe, athleteNotes });
      toast({ title: editing ? ta.updated : t.athlete.toast.workoutCompleted });
      onOpenChange(false);
    } catch (error) {
      console.error("Error saving workout:", error);
      toast({ title: t.common.error, description: t.athlete.toast.workoutStatusError, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={editing ? ta.edit : tw.finishTitle}
      description={tw.finishDescription}
      footer={
        <ModalActions>
          <Button onClick={handleSave} disabled={saving}>
            {saving && <Loader2 className="-ml-6 h-4 w-4 animate-spin" />}
            {editing ? ta.save : tw.completeWorkout}
          </Button>
        </ModalActions>
      }
    >
      <div className="space-y-5">
        <EffortPicker value={rpe} onChange={setRpe} />

        <div className="grid grid-cols-2 gap-x-3 gap-y-4">
          <Field
            id="finish-time"
            label={tw.elapsedTime}
            placeholder="h:mm:ss"
            inputMode="numeric"
            aria-invalid={timeInvalid}
            aria-describedby={timeInvalid ? "finish-time-error" : undefined}
            value={form.time}
            onBlur={() => setForm((f) => ({ ...f, time: normalizeDurationInput(f.time) }))}
            onChange={(e) => {
              const typed = nextDurationInput(form.time, e.target.value, timeMode.current);
              timeMode.current = typed.mode;
              setForm((f) => ({ ...f, time: typed.value }));
            }}
          />
          <Field
            id="finish-distance"
            label={isSwim ? tw.distanceM : tw.distanceKm}
            placeholder={isSwim ? tw.distanceSwimPlaceholder : tw.distancePlaceholder}
            inputMode="decimal"
            value={form.distance}
            onChange={set("distance")}
          />
          {(timeInvalid || avgSpeed || avgPace) && (
            <p id="finish-time-error" className={timeInvalid ? "col-span-2 -mt-2 text-xs text-destructive-ink" : "col-span-2 -mt-1 text-sm text-muted-foreground tabular-nums"}>
              {timeInvalid ? tw.elapsedTimeInvalid : (
                <>
                  {isCycle ? ta.metrics.avgSpeed : ta.metrics.avgPace}{" "}
                  <span className="font-semibold text-foreground">{avgSpeed ? formatSpeed(avgSpeed) : formatPace(avgPace, type)}</span>
                </>
              )}
            </p>
          )}
          <div className={isCycle ? undefined : "col-span-2"}>
            <Field id="finish-hr" label={tw.avgHeartRate} placeholder={tw.avgHeartRatePlaceholder} inputMode="numeric" value={form.hr} onChange={set("hr")} />
          </div>
          {isCycle && (
            <Field id="finish-power" label={`${ta.metrics.avgPower} (W)`} placeholder={tw.avgPowerPlaceholder} inputMode="numeric" value={form.power} onChange={set("power")} />
          )}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="finish-notes">{ts.notesLabel}</Label>
          <Textarea id="finish-notes" rows={2} className="min-h-[72px] resize-none" placeholder={ts.notesPlaceholder} value={form.notes} onChange={set("notes")} />
        </div>
      </div>
    </ResponsiveModal>
  );
};

export default FinishWorkoutSheet;

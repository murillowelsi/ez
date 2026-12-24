import { Button } from "@/components/ui/button";
import { useEffect, useState } from "react";
import { durationSeconds, formatClock, paceToText, parseClock, secondsToDuration, textToPace } from "@/utils/stageInput";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type {
  DurationType,
  DurationUnit,
  IntensityType,
  StageType,
  SwimmingDrillType,
  SwimmingEquipmentType,
  SwimmingStrokeType,
  WorkoutStage,
  WorkoutType,
} from "@/types/workout";
import {
  createDefaultStage,
  durationTypesByWorkout,
  getDefaultIntervalType,
  intensityTypesByWorkout,
  stageTypesByWorkout,
  swimmingDistancePresets,
} from "@/types/workout";
import { useLanguage } from "@/contexts/LanguageContext";
import { TimeHint } from "@/components/workout/TimeHint";
import { workoutLabels } from "@/utils/workoutLabels";
import { ChevronRight, Minus, Plus, Trash2 } from "lucide-react";

interface StageEditorProps {
  stage: WorkoutStage;
  onChange: (stage: WorkoutStage) => void;
  /** Closes the form; not needed where it stays open beside the list */
  onDone?: () => void;
  workoutType?: WorkoutType;
  /** Repeat blocks: open one of the block's stages in the editor */
  onEditNested?: (stageId: string) => void;
  /** One-line summary of a stage (duration · target) for the block's list */
  describe?: (stage: WorkoutStage) => string;
}


const StageEditor = ({ stage, onChange, onDone, workoutType = "running", onEditNested, describe }: StageEditorProps) => {
  const { t } = useLanguage();
  const L = workoutLabels(t);
  const te = t.admin.workoutEditor;
  const isRepeat = stage.type === "repeat";
  const isSwimming = workoutType === "swimming";

  const availableStageTypes = stageTypesByWorkout[workoutType];
  const availableDurationTypes = durationTypesByWorkout[workoutType];
  const availableIntensityTypes = intensityTypesByWorkout[workoutType];

  const handleTypeChange = (type: StageType) => {
    if (type === "repeat") {
      onChange({
        ...stage,
        type,
        repeatCount: 2,
        stages: [createDefaultStage(getDefaultIntervalType(workoutType)), createDefaultStage("recovery")],
      });
    } else {
      onChange({ ...stage, type, repeatCount: undefined, stages: undefined });
    }
  };

  const setRepeatCount = (count: number) =>
    onChange({ ...stage, repeatCount: Math.min(50, Math.max(2, count)) });

  const handleDurationTypeChange = (type: DurationType) => {
    onChange({
      ...stage,
      duration: {
        type,
        value: type === "lapButton" ? undefined : stage.duration.value,
        unit: type === "distance" ? "km" : type === "time" ? "min" : type === "power" ? "w" : undefined,
      },
    });
  };

  const handleDurationValueChange = (value: string) => {
    const numValue = parseFloat(value);
    onChange({ ...stage, duration: { ...stage.duration, value: isNaN(numValue) ? undefined : numValue } });
  };

  const handleDurationUnitChange = (unit: DurationUnit) => {
    onChange({ ...stage, duration: { ...stage.duration, unit } });
  };

  const handleSwimmingDistancePreset = (value: string) => {
    if (value === "custom") {
      onChange({ ...stage, duration: { ...stage.duration, value: undefined, unit: "m" } });
    } else {
      onChange({ ...stage, duration: { ...stage.duration, value: parseInt(value), unit: "m" } });
    }
  };

  const handleStrokeTypeChange = (strokeType: SwimmingStrokeType) => {
    onChange({ ...stage, strokeType });
  };

  const handleDrillTypeChange = (drillType: SwimmingDrillType) => {
    onChange({ ...stage, drillType });
  };

  const handleEquipmentChange = (equipment: SwimmingEquipmentType) => {
    onChange({ ...stage, equipment });
  };

  const handleIntensityTypeChange = (type: IntensityType) => {
    let unit: string | undefined = undefined;
    let defaultValue: number | undefined = undefined;

    if (type === "pace") unit = "min/km";
    if (type === "speed") unit = "km/h";
    if (type === "cadence" || type === "bikeCadence") unit = "rpm";
    if (type === "customHeartRate") unit = "bpm";
    if (type === "customPower") unit = "W";
    if (type === "heartRateZone" || type === "powerZone" || type === "paceZone") defaultValue = 1;

    onChange({
      ...stage,
      intensity: { type, value: defaultValue, min: undefined, max: undefined, unit },
    });
  };

  const handleIntensityMinChange = (value: string) => {
    const numValue = parseFloat(value);
    onChange({ ...stage, intensity: { ...stage.intensity, min: isNaN(numValue) ? undefined : numValue } });
  };

  const handleIntensityMaxChange = (value: string) => {
    const numValue = parseFloat(value);
    onChange({ ...stage, intensity: { ...stage.intensity, max: isNaN(numValue) ? undefined : numValue } });
  };

  const handleIntensityZoneChange = (zone: string) => {
    onChange({ ...stage, intensity: { ...stage.intensity, value: parseInt(zone) } });
  };

  const handleNotesChange = (notes: string) => {
    onChange({ ...stage, notes: notes || undefined });
  };

  const handleNestedStageChange = (index: number, nestedStage: WorkoutStage) => {
    const newStages = [...(stage.stages || [])];
    newStages[index] = nestedStage;
    onChange({ ...stage, stages: newStages });
  };

  const handleAddNestedStage = () => {
    const newStage = createDefaultStage(getDefaultIntervalType(workoutType));
    onChange({ ...stage, stages: [...(stage.stages || []), newStage] });
    // Straight into the new stage, like "Add stage" at the top level
    onEditNested?.(newStage.id);
  };

  const handleDeleteNestedStage = (index: number) => {
    const newStages = (stage.stages || []).filter((_, i) => i !== index);
    onChange({ ...stage, stages: newStages });
  };

  const isPaceIntensity = ["pace", "targetPace", "cssBasedPace"].includes(stage.intensity.type);
  const needsRangeInput = ["speed", "bikeCadence", "cadence", "customHeartRate", "customPower", "pace"].includes(stage.intensity.type);
  const showDurationValue = stage.duration.type !== "lapButton";
  const showDistanceUnit = stage.duration.type === "distance";
  const showTimeUnit = stage.duration.type === "time";
  const showPowerUnit = stage.duration.type === "power";

  const se = t.admin.stageEditor;
  const getIntensityLabel = () =>
    stage.intensity.type === "none" ? se.value : L.intensity(stage.intensity.type);

  // Only the zone: its bpm, watts or pace differ per athlete (athleteRecords/{id}/zones)
  const zoneCount = stage.intensity.type === "powerZone" ? 7 : ["heartRateZone", "paceZone"].includes(stage.intensity.type) ? 5 : 0;

  return (
    <div className="grid grid-cols-2 items-start gap-x-3 gap-y-4">
      {/* Stage type — a block is created with "Add repetition", never by switching type */}
      {!isRepeat && (
        <div className="col-span-2 space-y-1.5">
          <Label>{te.type}</Label>
          <Select value={stage.type} onValueChange={handleTypeChange} label={te.type} options={availableStageTypes.map((type) => ({ value: type, label: L.stage(type) }))} />
        </div>
      )}

      {isRepeat && (
        <div className="col-span-2 flex items-center justify-between">
          <Label className="text-base">{te.repeatCount}</Label>
          <div className="flex items-center gap-1">
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11 rounded-full"
              disabled={(stage.repeatCount || 2) <= 2}
              onClick={() => setRepeatCount((stage.repeatCount || 2) - 1)}
              aria-label="-1"
            >
              <Minus className="h-4 w-4" />
            </Button>
            <span className="w-14 text-center text-2xl font-bold tabular-nums">{stage.repeatCount || 2}×</span>
            <Button
              variant="outline"
              size="icon"
              className="h-11 w-11 rounded-full"
              disabled={(stage.repeatCount || 2) >= 50}
              onClick={() => setRepeatCount((stage.repeatCount || 2) + 1)}
              aria-label="+1"
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}

      {/* Duration — non-repeat only */}
      {!isRepeat && (
        <>
          <div className="space-y-1.5">
            <Label>{se.duration}</Label>
            <Select value={stage.duration.type} onValueChange={handleDurationTypeChange} label={se.duration} options={availableDurationTypes.map((type) => ({ value: type, label: L.duration(type) }))} />
          </div>

          {showDurationValue && (
            <div className="space-y-1.5">
              <Label>
                {["distance", "time", "calories", "power"].includes(stage.duration.type)
                  ? L.duration(stage.duration.type)
                  : se.value}
              </Label>
              <div className="flex gap-2">
                {isSwimming && showDistanceUnit ? (
                  <Select
                    value={
                      stage.duration.value && swimmingDistancePresets.includes(stage.duration.value)
                        ? String(stage.duration.value)
                        : "custom"
                    }
                    onValueChange={handleSwimmingDistancePreset} label={L.duration("distance")} className="flex-1" options={[...swimmingDistancePresets.map((dist) => ({ value: String(dist), label: `${dist} m` })), { value: "custom", label: se.custom }]} />
                ) : showTimeUnit ? (
                  // Time as mm:ss; stored as before ({ value, unit: "min" | "sec" })
                  <ClockField
                    className="flex-1"
                    value={durationSeconds(stage.duration)}
                    parse={parseClock}
                    format={(n) => (n === undefined ? "" : formatClock(n))}
                    onCommit={(secs) =>
                      onChange({
                        ...stage,
                        duration:
                          secs === undefined
                            ? { ...stage.duration, value: undefined }
                            : { ...stage.duration, ...secondsToDuration(secs, stage.duration.unit) },
                      })
                    }
                    placeholder="mm:ss"
                    invalidLabel={se.clockInvalid}
                  />
                ) : (
                  <Input
                    type="number"
                    step="0.01"
                    value={stage.duration.value || ""}
                    onChange={(e) => handleDurationValueChange(e.target.value)}
                    placeholder="0.00"
                    className="flex-1"
                  />
                )}
                {showDistanceUnit && !isSwimming && (
                  <Select
                    value={stage.duration.unit || "km"}
                    onValueChange={(v) => handleDurationUnitChange(v as DurationUnit)} label={`${L.duration("distance")}: ${t.admin.quick.unit}`} className="w-24 shrink-0" options={[{ value: "km", label: "km" }, { value: "m", label: "m" }, { value: "mi", label: "mi" }]} />
                )}
                {showPowerUnit && (
                  <span className="flex items-center text-sm text-muted-foreground px-2">W</span>
                )}
              </div>
            </div>
          )}
          {/* Its own line, across both columns */}
          <div className="col-span-2 -mt-4 empty:hidden">
            <TimeHint stage={stage} onFix={(duration) => onChange({ ...stage, duration })} />
          </div>
        </>
      )}

      {/* Swimming fields — non-repeat only */}
      {isSwimming && !isRepeat && (
        <>
          <div className="space-y-1.5">
            <Label>{se.strokeType}</Label>
            <Select
              value={stage.strokeType || "freestyle"}
              onValueChange={(v) => handleStrokeTypeChange(v as SwimmingStrokeType)} label={se.strokeType} options={(Object.keys(t.workoutMeta.strokes) as SwimmingStrokeType[]).map((stroke) => ({ value: stroke, label: L.stroke(stroke) }))} />
          </div>

          <div className="space-y-1.5">
            <Label>{se.drillType}</Label>
            <Select
              value={stage.drillType || "none"}
              onValueChange={(v) => handleDrillTypeChange(v as SwimmingDrillType)} label={se.drillType} options={(Object.keys(t.workoutMeta.drills) as SwimmingDrillType[]).map((drill) => ({ value: drill, label: L.drill(drill) }))} />
          </div>

          <div className="space-y-1.5">
            <Label>{se.equipment}</Label>
            <Select
              value={stage.equipment || "none"}
              onValueChange={(v) => handleEquipmentChange(v as SwimmingEquipmentType)} label={se.equipment} options={(Object.keys(t.workoutMeta.swimEquipment) as SwimmingEquipmentType[]).map((equip) => ({ value: equip, label: L.swimEquipment(equip) }))} />
          </div>
        </>
      )}

      {/* Intensity goal — non-repeat only */}
      {!isRepeat && (
        <>
          <div className="space-y-1.5">
            <Label>{se.intensityGoal}</Label>
            <Select value={stage.intensity.type} onValueChange={handleIntensityTypeChange} label={se.intensityGoal} options={availableIntensityTypes.map((type) => ({ value: type, label: L.intensity(type) }))} />
          </div>

          {needsRangeInput && isPaceIntensity && (
            <div className="col-span-2 space-y-1.5">
              <Label>{getIntensityLabel()}</Label>
              {/* mm:ss on screen; stored as the same "m.ss" decimal in min / max */}
              <div className="flex items-start gap-2">
                <ClockField
                  className="flex-1"
                  value={stage.intensity.min}
                  parse={textToPace}
                  format={paceToText}
                  onCommit={(n) => onChange({ ...stage, intensity: { ...stage.intensity, min: n } })}
                  placeholder={`${se.min} mm:ss`}
                  ariaLabel={`${getIntensityLabel()} ${se.min}`}
                  invalidLabel={se.clockInvalid}
                />
                <span className="pt-2.5 text-sm text-muted-foreground shrink-0">{se.rangeTo}</span>
                <ClockField
                  className="flex-1"
                  value={stage.intensity.max}
                  parse={textToPace}
                  format={paceToText}
                  onCommit={(n) => onChange({ ...stage, intensity: { ...stage.intensity, max: n } })}
                  placeholder={`${se.max} mm:ss`}
                  ariaLabel={`${getIntensityLabel()} ${se.max}`}
                  invalidLabel={se.clockInvalid}
                />
                <span className="pt-2.5 text-sm text-muted-foreground shrink-0">{stage.intensity.unit || ""}</span>
              </div>
            </div>
          )}

          {needsRangeInput && !isPaceIntensity && (
            <div className="col-span-2 space-y-1.5">
              <Label>{getIntensityLabel()}</Label>
              <div className="flex items-center gap-2">
                <Input
                  type="number"
                  step="0.1"
                  value={stage.intensity.min ?? ""}
                  onChange={(e) => handleIntensityMinChange(e.target.value)}
                  placeholder={se.min}
                  className="flex-1"
                />
                <span className="text-sm text-muted-foreground shrink-0">{se.rangeTo}</span>
                <Input
                  type="number"
                  step="0.1"
                  value={stage.intensity.max ?? ""}
                  onChange={(e) => handleIntensityMaxChange(e.target.value)}
                  placeholder={se.max}
                  className="flex-1"
                />
                <span className="text-sm text-muted-foreground shrink-0">
                  {stage.intensity.unit || ""}
                </span>
              </div>
            </div>
          )}

          {zoneCount > 0 && (
            <div className="space-y-1.5">
              <Label>{getIntensityLabel()}</Label>
              <Select
                value={String(stage.intensity.value || 1)}
                onValueChange={handleIntensityZoneChange} label={getIntensityLabel()} options={Array.from({ length: zoneCount }, (_, i) => ({ value: String(i + 1), label: se.zone.replace("{{n}}", String(i + 1)) }))} />
            </div>
          )}
        </>
      )}

      {/* Nested stages — repeat only: each row opens that stage's full editor */}
      {isRepeat && (
        <div className="col-span-2 space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{te.stagesToRepeat}</p>
          {(stage.stages || []).map((nestedStage, index) => {
            return (
              <div key={nestedStage.id} className="flex items-center gap-1 rounded-2xl bg-foreground/5 pr-1">
                <button
                  type="button"
                  onClick={() => onEditNested?.(nestedStage.id)}
                  className="flex flex-1 min-w-0 items-center gap-3 p-3 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{L.stage(nestedStage.type)}</p>
                    {describe && <p className="text-xs text-muted-foreground truncate">{describe(nestedStage)}</p>}
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
                </button>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleDeleteNestedStage(index)}
                  disabled={(stage.stages || []).length <= 1}
                  className="h-9 w-9 text-muted-foreground hover:text-destructive shrink-0"
                  aria-label={t.common.delete}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            );
          })}
          <Button variant="outline" size="sm" onClick={handleAddNestedStage} className="w-full">
            <Plus className="h-4 w-4 mr-2" />
            {t.admin.workoutEditor.addStage}
          </Button>
        </div>
      )}

      {/* Notes */}
      <div className="col-span-2 space-y-1.5">
        <div className="flex items-baseline justify-between">
          <Label htmlFor="stage-notes">{se.notes}</Label>
          <span className="text-xs tabular-nums text-muted-foreground">{(stage.notes || "").length}/200</span>
        </div>
        <Textarea
          id="stage-notes"
          placeholder={se.notesPlaceholder}
          value={stage.notes || ""}
          onChange={(e) => handleNotesChange(e.target.value)}
          rows={2}
          maxLength={200}
          className="field-sizing-content min-h-16 resize-none"
        />
      </div>

      {onDone && (
        <Button onClick={onDone} className="col-span-2 w-full">
          {se.done}
        </Button>
      )}
    </div>
  );
};

/**
 * Text field for mm:ss values (time or pace). Keeps what is being typed and only
 * reports a value once it reads; shows a hint when it can't.
 */
function ClockField({
  value,
  parse,
  format,
  onCommit,
  placeholder,
  invalidLabel,
  ariaLabel,
  className,
}: {
  value: number | undefined;
  parse: (text: string) => number | undefined;
  format: (n: number | undefined) => string;
  onCommit: (n: number | undefined) => void;
  placeholder: string;
  invalidLabel: string;
  ariaLabel?: string;
  className?: string;
}) {
  const [text, setText] = useState(() => format(value));
  const [invalid, setInvalid] = useState(false);
  // Outside changes (another stage, undo) replace the text unless it already means the same
  useEffect(() => {
    setText((current) => (parse(current) === value ? current : format(value)));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);
  return (
    <div className={className}>
      <Input
        inputMode="numeric"
        autoComplete="off"
        value={text}
        placeholder={placeholder}
        aria-label={ariaLabel}
        aria-invalid={invalid}
        onChange={(e) => {
          const next = e.target.value;
          setText(next);
          const parsed = parse(next);
          if (next.trim() === "" || parsed !== undefined) {
            setInvalid(false);
            onCommit(parsed);
          }
        }}
        onBlur={() => {
          const parsed = parse(text);
          setInvalid(text.trim() !== "" && parsed === undefined);
          if (parsed !== undefined) setText(format(parsed));
        }}
        className="tabular-nums"
      />
      {invalid && <p className="mt-1 text-xs text-destructive-ink">{invalidLabel}</p>}
    </div>
  );
}

export default StageEditor;

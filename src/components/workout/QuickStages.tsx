import { Button } from "@/components/ui/button";
import { CloseButton } from "@/components/CloseButton";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import { sportKey } from "@/components/timeline/sport";
import type { DurationUnit, WorkoutStage, WorkoutType } from "@/types/workout";
import { TimeHint } from "@/components/workout/TimeHint";
import { patchStage, quickCooldown, quickWarmup } from "@/utils/quickWorkout";
import { REST, stageTarget } from "@/utils/workoutLibrary";
import { workoutLabels } from "@/utils/workoutLabels";
import { Minus, Plus } from "lucide-react";
import { useEffect, useState, type ReactNode } from "react";

/** A number that can be left empty while typing; accepts "7,5" and "7.5" */
function NumberField({ value, onChange, label }: { value?: number; onChange: (n?: number) => void; label: string }) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  const parse = (raw: string) => {
    const n = Number(raw.replace(",", "."));
    return raw.trim() && Number.isFinite(n) && n > 0 ? n : undefined;
  };
  useEffect(() => {
    setText((current) => (parse(current) === value ? current : value === undefined ? "" : String(value)));
  }, [value]);
  return (
    <div className="min-w-0 sm:w-20 sm:shrink-0">
      <Input
        inputMode="decimal"
        aria-label={label}
        value={text}
        onFocus={(e) => e.target.select()}
        onChange={(e) => {
          const raw = e.target.value.replace(/[^\d.,]/g, "").slice(0, 6);
          setText(raw);
          onChange(parse(raw));
        }}
        className="h-10 !px-2 text-center"
      />
    </div>
  );
}

interface Props {
  sport: WorkoutType;
  stages: WorkoutStage[];
  onChange: (stages: WorkoutStage[]) => void;
  /** At the end of the row of buttons */
  action?: ReactNode;
}

/** Every number of a workout on one screen: how much, how hard, how many times */
export function QuickStages({ sport, stages, onChange, action }: Props) {
  const { t } = useLanguage();
  const tq = t.admin.quick;
  const L = workoutLabels(t);
  const units: DurationUnit[] = sport === "swimming" ? ["m", "min", "sec"] : ["km", "m", "min", "sec"];
  const patch = (id: string, change: Partial<WorkoutStage>) => onChange(patchStage(stages, id, change));

  const anyRemovable = stages.some((s) => s.type === "warmup" || s.type === "cooldown");

  const row = (s: WorkoutStage) => {
    const name = L.stage(s.type);
    const counted = s.duration.type === "time" || s.duration.type === "distance";
    const unit = s.duration.unit ?? "min";
    const zoned = s.intensity.type === "paceZone" || (sport !== "swimming" && ["none", "heartRateZone", "powerZone"].includes(s.intensity.type));
    const zones = s.intensity.type === "powerZone" ? 7 : 5;
    const removable = s.type === "warmup" || s.type === "cooldown";
    // A row without a remove button gives that room to its last field: columns in line, no empty slot
    const stretch = anyRemovable && !removable;
    return (
      <div key={s.id} role="group" aria-label={name} className="glass-panel py-2 pl-4 pr-3">
        <div className="grid grid-cols-3 items-center gap-2 sm:flex">
          <span className={cn("min-w-0 flex-1 text-sm font-semibold", removable ? "max-sm:-order-2 max-sm:col-span-2" : "max-sm:col-span-3")}>
            {/* The dot of the editor's list: paler for the easy parts */}
            <span aria-hidden className="mr-2.5 inline-block h-2.5 w-2.5 rounded-full" style={{ backgroundColor: `hsl(var(--sport-${sportKey(sport)}) / ${REST.includes(s.type) ? 0.4 : 1})` }} />
            {name}
          </span>
          {counted ? (
            <>
              <NumberField
                label={`${name}: ${tq.amount}`}
                value={s.duration.value}
                onChange={(value) => patch(s.id, { duration: { ...s.duration, value } })}
              />
              <Select
                value={unit}
                onValueChange={(v) => patch(s.id, { duration: { ...s.duration, type: v === "min" || v === "sec" ? "time" : "distance", unit: v as DurationUnit } })} label={`${name}: ${tq.unit}`} compact className="sm:w-24 sm:shrink-0" options={[...new Set([...units, unit])].map((u) => ({ value: u, label: u === "sec" ? "s" : u }))} />
            </>
          ) : (
            <span className="text-sm text-muted-foreground">
              {s.duration.type === "lapButton" ? t.admin.workouts.untilLap : `${s.duration.value ?? ""} ${s.duration.unit ?? ""}`}
            </span>
          )}
          {zoned ? (
            <Select
              value={s.intensity.type === "none" ? "0" : String(s.intensity.value ?? 0)}
              onValueChange={(v) =>
                patch(s.id, {
                  intensity: v === "0" ? { type: "none" } : { type: s.intensity.type === "none" ? "heartRateZone" : s.intensity.type, value: Number(v) },
                })
              } label={`${name}: ${tq.zone}`} compact className={cn("sm:shrink-0", stretch ? "sm:w-42" : "sm:w-32")} options={[{ value: "0", label: tq.noZone }, ...Array.from({ length: zones }, (_, i) => ({ value: String(i + 1), label: `Z${i + 1}` }))]} />
          ) : (
            stageTarget(s) && <span className="text-sm text-muted-foreground">{stageTarget(s)}</span>
          )}
          {removable && <span className="flex w-8 shrink-0 justify-center max-sm:-order-1 max-sm:w-auto max-sm:justify-end">
            <CloseButton size="xs" aria-label={`${t.common.remove}: ${name}`} onClick={() => onChange(stages.filter((x) => x.id !== s.id))} />
          </span>}
        </div>
        <TimeHint stage={s} onFix={(duration) => patch(s.id, { duration })} />
      </div>
    );
  };

  const repeatButton = (s: WorkoutStage, step: 1 | -1) => {
    const next = (s.repeatCount ?? 2) + step;
    return (
      <Button type="button" variant="outline" size="icon" disabled={next < 2 || next > 50} aria-label={step > 0 ? "+1" : "-1"} onClick={() => patch(s.id, { repeatCount: next })}>
        {step > 0 ? <Plus className="h-4 w-4" /> : <Minus className="h-4 w-4" />}
      </Button>
    );
  };

  const hasBlock = stages.some((s) => s.type === "repeat");
  const missing = (type: "warmup" | "cooldown") => !stages.some((s) => s.type === type);

  return (
    <section className="space-y-2" aria-label={t.admin.workoutEditor.stagesTitle}>
      <h3 className="px-1 text-base font-bold">{t.admin.workoutEditor.stagesTitle}</h3>
      <div className="space-y-1.5">
        {stages.map((s) =>
          s.type === "repeat" ? (
            <div key={s.id} role="group" aria-label={L.stage("repeat")} className="rounded-[34px] border border-dashed border-foreground/25 p-1.5">
              <div className="flex items-center justify-between gap-2 pb-1.5 pl-4 pr-3">
                <span className="text-sm font-bold">{t.admin.workoutEditor.repeatCount}</span>
                <div className="flex items-center gap-1">
                  {repeatButton(s, -1)}
                  <span aria-live="polite" className="w-12 text-center text-lg font-bold tabular-nums">{s.repeatCount ?? 2}×</span>
                  {repeatButton(s, 1)}
                </div>
              </div>
              <div className="space-y-1.5">{(s.stages ?? []).map(row)}</div>
            </div>
          ) : (
            row(s)
          )
        )}
      </div>
      {(missing("warmup") || missing("cooldown") || action) && (
        <div className="flex flex-wrap gap-2 pt-1">
          {missing("warmup") && (
            <Button type="button" variant="outline" onClick={() => onChange([quickWarmup(sport), ...stages])}>
              <Plus className="mr-1.5 h-4 w-4" />{L.stage("warmup")}
            </Button>
          )}
          {missing("cooldown") && (
            <Button type="button" variant="outline" onClick={() => onChange([...stages, quickCooldown(sport)])}>
              <Plus className="mr-1.5 h-4 w-4" />{L.stage("cooldown")}
            </Button>
          )}
          {action && <div className="sm:ml-auto">{action}</div>}
        </div>
      )}
      {hasBlock && <span className="sr-only">{tq.blockHint}</span>}
    </section>
  );
}

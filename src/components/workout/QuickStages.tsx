import { Button } from "@/components/ui/button";
import { CloseButton } from "@/components/CloseButton";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import type { DurationUnit, WorkoutStage, WorkoutType } from "@/types/workout";
import { TimeHint } from "@/components/workout/TimeHint";
import { patchStage, quickCooldown, quickWarmup } from "@/utils/quickWorkout";
import { stageTarget } from "@/utils/workoutLibrary";
import { workoutLabels } from "@/utils/workoutLabels";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";

/** A number that can be left empty while typing; accepts "7,5" and "7.5" */
function NumberField({ value, onChange, label, integer }: { value?: number; onChange: (n?: number) => void; label: string; integer?: boolean }) {
  const [text, setText] = useState(value === undefined ? "" : String(value));
  const parse = (raw: string) => {
    const n = Number(raw.replace(",", "."));
    return raw.trim() && Number.isFinite(n) && n > 0 ? n : undefined;
  };
  useEffect(() => {
    setText((current) => (parse(current) === value ? current : value === undefined ? "" : String(value)));
  }, [value]);
  return (
    <Input
      inputMode={integer ? "numeric" : "decimal"}
      aria-label={label}
      value={text}
      onFocus={(e) => e.target.select()}
      onChange={(e) => {
        const raw = e.target.value.replace(integer ? /\D/g : /[^\d.,]/g, "").slice(0, 6);
        setText(raw);
        onChange(parse(raw));
      }}
      className={cn("h-10 min-w-0 text-center text-base tabular-nums", integer ? "!w-20" : "max-sm:!w-full sm:!w-20")}
    />
  );
}

interface Props {
  sport: WorkoutType;
  stages: WorkoutStage[];
  onChange: (stages: WorkoutStage[]) => void;
}

/** Every number of a workout on one screen: how much, how hard, how many times */
export function QuickStages({ sport, stages, onChange }: Props) {
  const { t } = useLanguage();
  const tq = t.admin.quick;
  const L = workoutLabels(t);
  const units: DurationUnit[] = sport === "swimming" ? ["m", "min", "sec"] : ["km", "m", "min", "sec"];
  const patch = (id: string, change: Partial<WorkoutStage>) => onChange(patchStage(stages, id, change));

  const row = (s: WorkoutStage) => {
    const name = L.stage(s.type);
    const counted = s.duration.type === "time" || s.duration.type === "distance";
    const unit = s.duration.unit ?? "min";
    const zoned = s.intensity.type === "paceZone" || (sport !== "swimming" && ["none", "heartRateZone", "powerZone"].includes(s.intensity.type));
    const zones = s.intensity.type === "powerZone" ? 7 : 5;
    const removable = s.type === "warmup" || s.type === "cooldown";
    return (
      <div key={s.id} role="group" aria-label={name} className="py-2.5">
        <div className="grid grid-cols-3 items-center gap-2 sm:flex">
          <span className={cn("min-w-0 flex-1 text-sm font-medium", removable ? "max-sm:-order-2 max-sm:col-span-2" : "max-sm:col-span-3")}>{name}</span>
          {counted ? (
            <>
              <NumberField
                label={`${name}: ${tq.amount}`}
                value={s.duration.value}
                onChange={(value) => patch(s.id, { duration: { ...s.duration, value } })}
              />
              <Select
                value={unit}
                onValueChange={(v) => patch(s.id, { duration: { ...s.duration, type: v === "min" || v === "sec" ? "time" : "distance", unit: v as DurationUnit } })}
              >
                <SelectTrigger className="h-10 max-sm:!w-full sm:!w-20 sm:shrink-0" aria-label={`${name}: ${tq.unit}`}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {[...new Set([...units, unit])].map((u) => (
                    <SelectItem key={u} value={u}>{u === "sec" ? "s" : u}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
              }
            >
              <SelectTrigger className="h-10 max-sm:!w-full sm:!w-28 sm:shrink-0" aria-label={`${name}: ${tq.zone}`}><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="0">{tq.noZone}</SelectItem>
                {Array.from({ length: zones }, (_, i) => (
                  <SelectItem key={i + 1} value={String(i + 1)}>Z{i + 1}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            stageTarget(s) && <span className="text-sm text-muted-foreground">{stageTarget(s)}</span>
          )}
          {/* Keeps the columns in line when only some rows can go */}
          <span className={cn("flex w-8 shrink-0 justify-center max-sm:-order-1 max-sm:w-auto max-sm:justify-end", !removable && "max-sm:hidden")}>
            {removable && <CloseButton size="xs" aria-label={`${t.common.remove}: ${name}`} onClick={() => onChange(stages.filter((x) => x.id !== s.id))} />}
          </span>
        </div>
        <TimeHint stage={s} onFix={(duration) => patch(s.id, { duration })} />
      </div>
    );
  };

  const hasBlock = stages.some((s) => s.type === "repeat");
  const missing = (type: "warmup" | "cooldown") => !stages.some((s) => s.type === type);

  return (
    <div className="space-y-2">
      <div className="divide-y divide-border/50 rounded-2xl border px-3">
        {stages.map((s) =>
          s.type === "repeat" ? (
            <div key={s.id} role="group" aria-label={L.stage("repeat")} className="py-2.5">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold">{L.stage("repeat")}</span>
                <NumberField integer label={tq.times} value={s.repeatCount} onChange={(repeatCount) => patch(s.id, { repeatCount })} />
                <span className="text-sm text-muted-foreground">{tq.times}</span>
              </div>
              <div className="mt-1.5 divide-y divide-border/50 border-l-2 border-primary/50 pl-3">{(s.stages ?? []).map(row)}</div>
            </div>
          ) : (
            row(s)
          )
        )}
      </div>
      {(missing("warmup") || missing("cooldown")) && (
        <div className="flex flex-wrap gap-2">
          {missing("warmup") && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange([quickWarmup(sport), ...stages])}>
              <Plus className="mr-1.5 h-4 w-4" />{L.stage("warmup")}
            </Button>
          )}
          {missing("cooldown") && (
            <Button type="button" variant="ghost" size="sm" onClick={() => onChange([...stages, quickCooldown(sport)])}>
              <Plus className="mr-1.5 h-4 w-4" />{L.stage("cooldown")}
            </Button>
          )}
        </div>
      )}
      {hasBlock && <span className="sr-only">{tq.blockHint}</span>}
    </div>
  );
}

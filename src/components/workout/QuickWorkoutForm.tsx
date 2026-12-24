import { SportIcon } from "@/components/icons/sport-icons";
import { GlassTabs } from "@/components/liquid-glass";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { useLanguage } from "@/contexts/LanguageContext";
import type { Workout, WorkoutFormData, WorkoutType } from "@/types/workout";
import { modalityColors } from "@/utils/modalityColors";
import { findSameWorkout, quickStages, type QuickShape } from "@/utils/quickWorkout";
import { libraryTitle } from "@/utils/workoutLibrary";
import { Dumbbell } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { QuickStages } from "./QuickStages";

const SPORTS: WorkoutType[] = ["running", "cycling", "swimming", "strength"];

export interface QuickDraft extends WorkoutFormData {
  shape: QuickShape;
  /** Changing a library workout for these athletes only: the sport and the shape are set */
  basedOn?: Workout;
}

interface Props {
  draft: QuickDraft;
  onChange: (draft: QuickDraft) => void;
  /** Name used when the coach types none */
  suggestedName: string;
  library: Workout[];
  onUseExisting: (workout: Workout) => void;
  onFullEditor: () => void;
}

/** A workout for one day, made of its numbers. It stays out of the library unless the coach says so. */
export function QuickWorkoutForm({ draft, onChange, suggestedName, library, onUseExisting, onFullEditor }: Props) {
  const { t } = useLanguage();
  const tq = t.admin.quick;
  const set = (change: Partial<QuickDraft>) => onChange({ ...draft, ...change });
  const toLibrary = !draft.oneOff;
  const twin = useMemo(
    () => (toLibrary ? findSameWorkout(library, { ...draft, name: draft.name || suggestedName }) : undefined),
    [toLibrary, library, draft, suggestedName]
  );

  // The notice opens below the switch, which on a phone can be under the footer
  const noticeRef = useRef<HTMLDivElement>(null);
  const twinId = twin?.id;
  useEffect(() => {
    if (twinId) noticeRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }, [twinId]);

  return (
    <div className="space-y-4">
      {!draft.basedOn && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <GlassTabs<WorkoutType>
            size="md"
            className="max-sm:!flex max-sm:w-full max-sm:[&>[role=radio]]:flex-1"
            aria-label={tq.sport}
            value={draft.type}
            onValueChange={(type) => set({ type, stages: quickStages(type, draft.shape) })}
            options={SPORTS.map((type) => ({
              value: type,
              "aria-label": t.workoutMeta.types[type],
              label: (
                <span className="flex items-center gap-1.5">
                  <SportIcon type={type} className="h-4 w-4" style={{ color: modalityColors[type] }} aria-hidden />
                  <span className="max-sm:hidden">{t.workoutMeta.types[type]}</span>
                </span>
              ),
            }))}
          />
          {draft.type !== "strength" && (
            <GlassTabs<QuickShape>
              size="md"
              className="max-sm:!flex max-sm:w-full max-sm:[&>[role=radio]]:flex-1"
              aria-label={tq.shape}
              value={draft.shape}
              onValueChange={(shape) => set({ shape, stages: quickStages(draft.type, shape) })}
              options={[
                { value: "steady", label: t.admin.workouts.kinds.steady },
                { value: "intervals", label: t.admin.workouts.kinds.intervals },
              ]}
            />
          )}
        </div>
      )}

      {draft.type === "strength" ? (
        <div className="flex flex-col items-center gap-4 rounded-2xl bg-foreground/5 px-4 py-10 text-center">
          <p className="max-w-sm text-sm text-muted-foreground">{tq.strengthHint}</p>
          <Button onClick={onFullEditor}>
            <Dumbbell className="mr-2 h-4 w-4" />
            {tq.chooseExercises}
          </Button>
        </div>
      ) : (
        <>
          <QuickStages sport={draft.type} stages={draft.stages} onChange={(stages) => set({ stages })} />

          <div className="grid gap-3 md:grid-cols-2">
            <div className="space-y-1.5">
              <label htmlFor="quick-name" className="text-sm font-medium">{tq.name}</label>
              <Input id="quick-name" value={draft.name} placeholder={suggestedName} onChange={(e) => set({ name: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="quick-notes" className="text-sm font-medium">{tq.notes}</label>
              <Input id="quick-notes" value={draft.notes ?? ""} placeholder={tq.notesPlaceholder} onChange={(e) => set({ notes: e.target.value })} />
            </div>
          </div>

          <div className="rounded-2xl bg-foreground/5 p-3">
            <label className="flex items-center justify-between gap-3">
              <span className="min-w-0">
                <span className="block text-sm font-medium">{tq.saveToLibrary}</span>
                <span className="block text-xs text-muted-foreground">{toLibrary ? tq.savedHint : tq.oneOffHint}</span>
              </span>
              <Switch checked={toLibrary} onCheckedChange={(on) => set({ oneOff: !on })} />
            </label>
            {twin && (
              <div ref={noticeRef} role="status" className="mt-3 scroll-mb-4 flex flex-wrap items-center justify-between gap-2 border-t pt-3">
                <p className="min-w-0 flex-1 text-sm">{tq.exists.replace("{{name}}", libraryTitle(twin, suggestedName))}</p>
                <Button type="button" size="sm" variant="outline" onClick={() => onUseExisting(twin)}>{tq.useExisting}</Button>
              </div>
            )}
          </div>

          {!draft.basedOn && (
            <button type="button" onClick={onFullEditor} className="min-h-9 text-sm font-medium text-primary hover:underline">
              {tq.fullEditor}
            </button>
          )}
        </>
      )}
    </div>
  );
}

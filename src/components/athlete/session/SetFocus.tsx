import { Button } from "@/components/glass/AppButton";
import { GlassTabs } from "@/components/liquid-glass";
import { ActionMenu } from "@/components/ui/action-menu";
import { Card } from "@/components/ui/card";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useLanguage } from "@/contexts/LanguageContext";
import { exerciseInstructions, workoutExerciseTitle } from "@/data/openReps";
import { cn } from "@/lib/utils";
import type { Exercise, WorkoutExercise } from "@/types/exercise";
import type { SetProgressData } from "@/types/workoutAssignment";
import type { SuggestedSet } from "@/utils/setSuggestion";
import { formatHold, parseTimedReps } from "@/utils/timedReps";
import { Check, Flame, Info, Minus, MoreHorizontal, Play, Plus, Square, Weight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ExerciseMedia, exerciseMedia } from "./ExerciseMedia";

interface Props {
  item: WorkoutExercise;
  exercise?: Exercise;
  sets: SetProgressData[];
  setIndex: number;
  suggestion: SuggestedSet | null;
  previous: SetProgressData | null;
  target: string;
  asksLoad: boolean;
  onSelectSet: (setIndex: number) => void;
  onChange: (field: "reps" | "weight", value: string) => void;
  onStep: (field: "reps" | "weight", delta: number) => void;
  onToggleComplete: () => void;
  onToggleWarmup: () => void;
  onAddSet: () => void;
  onRemoveSet: () => void;
  /** Sound can only be unlocked by a tap, and a timed set ends without one */
  onHoldStart: () => void;
  /** From a finished set back to the one to do; none when all are done */
  onBackToCurrent?: () => void;
}

const WEIGHT_STEP = 2.5;

/** One big number with − and +; tap it to type */
function BigValue({ id, value, suggested, unit, label, step, decimal, onChange, onStep }: {
  id: string;
  value: string;
  suggested?: string;
  unit: string;
  label: string;
  step: number;
  decimal?: boolean;
  onChange: (value: string) => void;
  onStep: (delta: number) => void;
}) {
  const shown = value || suggested || "";
  return (
    <Card className="flex items-center gap-2 rounded-[28px] p-2">
      <Button type="button" variant="outline" size="icon" aria-label={`−${step} ${unit}`} onClick={() => onStep(-step)} className="!h-14 !w-14 shrink-0 [&_svg]:!size-6">
        <Minus />
      </Button>
      <label htmlFor={id} className="flex min-w-0 flex-1 cursor-text items-baseline justify-center gap-1.5">
        <input
          id={id}
          type="text"
          data-big-number=""
          inputMode={decimal ? "decimal" : "numeric"}
          enterKeyHint="done"
          autoComplete="off"
          value={value}
          placeholder={suggested || "–"}
          aria-label={label}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()}
          style={{ width: `${Math.min(6, Math.max(1, shown.length)) + 0.4}ch` }}
          className="min-w-0 bg-transparent text-center font-display text-[40px] font-extrabold leading-none tabular-nums outline-hidden placeholder:text-foreground"
        />
        <span className="text-base font-medium text-muted-foreground">{unit}</span>
      </label>
      <Button type="button" variant="outline" size="icon" aria-label={`+${step} ${unit}`} onClick={() => onStep(step)} className="!h-14 !w-14 shrink-0 [&_svg]:!size-6">
        <Plus />
      </Button>
    </Card>
  );
}

/** The one set the athlete is doing: the movement, the numbers and one big button. */
export function SetFocus({
  item, exercise, sets, setIndex, suggestion, previous, target, asksLoad,
  onSelectSet, onChange, onStep, onToggleComplete, onToggleWarmup, onAddSet, onRemoveSet, onHoldStart, onBackToCurrent,
}: Props) {
  const { t, language } = useLanguage();
  const ts = t.athlete.session;
  const set = sets[setIndex];
  const media = exerciseMedia(item, exercise);
  const name = workoutExerciseTitle(item, exercise, language) || ts.exerciseFallback;
  const instructions = exerciseInstructions(media.animation, language, exercise?.instructions || item.exerciseInstructions, exercise);
  const number = String(setIndex + 1);

  const [howTo, setHowTo] = useState(false);
  const [loadShown, setLoadShown] = useState(false);
  const showLoad = asksLoad || loadShown;

  // Timed holds ("30s"): a countdown that completes the set by itself
  const holdSeconds = parseTimedReps(item.reps);
  const [holdEndsAt, setHoldEndsAt] = useState<number | null>(null);
  const [now, setNow] = useState(0);
  const completeRef = useRef(onToggleComplete);
  completeRef.current = onToggleComplete;
  useEffect(() => {
    if (!holdEndsAt) return;
    const id = window.setInterval(() => {
      setNow(Date.now());
      if (Date.now() < holdEndsAt) return;
      window.clearInterval(id);
      setHoldEndsAt(null);
      navigator.vibrate?.([200, 100, 200]);
      completeRef.current();
    }, 250);
    return () => window.clearInterval(id);
  }, [holdEndsAt]);
  const holdLeft = holdEndsAt ? Math.max(0, Math.ceil((holdEndsAt - now) / 1000)) : holdSeconds ?? 0;
  const timed = !!holdSeconds && !set.completed;

  const previousText = previous
    ? [previous.weight && `${previous.weight} kg`, previous.reps && (previous.weight ? `× ${previous.reps}` : previous.reps)].filter(Boolean).join(" ")
    : "";

  return (
    <div className="mx-auto flex h-full min-h-fit w-full max-w-lg flex-col overflow-clip gap-3 px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      {/* Takes whatever room is left, so the numbers and the button are always on screen */}
      <button
        type="button"
        onClick={() => setHowTo(true)}
        aria-label={`${ts.howToPerform}: ${name}`}
        className="relative min-h-0 flex-1 overflow-hidden rounded-3xl"
      >
        <ExerciseMedia media={media} alt={name} className="absolute inset-0 h-full w-full" />
      </button>

      <div className="flex items-center gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="line-clamp-2 text-xl font-bold leading-tight wrap-break-word" aria-live="polite">{name}</h1>
          <p className="mt-0.5 truncate text-sm text-muted-foreground">{target}</p>
        </div>
        <ActionMenu
          title={name}
          items={[
            { icon: Info, label: ts.howToPerform, onClick: () => setHowTo(true) },
            { icon: Weight, label: ts.addLoad, onClick: () => setLoadShown(true), hidden: showLoad },
            { icon: Flame, label: set.warmup ? ts.warmupOff : ts.warmupOn, onClick: onToggleWarmup },
            { icon: Plus, label: ts.addSetLabel, onClick: onAddSet },
            { icon: Minus, label: ts.removeSetLabel, onClick: onRemoveSet, hidden: sets.length < 2 },
          ]}
        >
          <Button type="button" variant="outline" size="icon" aria-label={t.common.actions}>
            <MoreHorizontal />
          </Button>
        </ActionMenu>
      </div>

      {item.notes?.trim() && (
        <p className="line-clamp-2 rounded-2xl bg-primary/10 px-3 py-2 text-sm">{item.notes}</p>
      )}

      {/* Sets of this exercise; tap one to see or fix it */}
      <GlassTabs
        size="lg"
        aria-label={ts.setHeader}
        className="!flex w-full [&>:not(canvas):not(svg)]:min-w-0 [&>:not(canvas):not(svg)]:flex-1 [&>:not(canvas):not(svg)]:!px-0 !text-base"
        value={String(setIndex)}
        onValueChange={(v) => {
          setHoldEndsAt(null);
          onSelectSet(Number(v));
        }}
        options={sets.map((s, i) => ({
          value: String(i),
          "aria-label": ts.goToSet.replace("{{n}}", String(i + 1)),
          label: s.completed ? undefined : s.warmup ? ts.warmupShort : String(i + 1),
          icon: s.completed ? <Check className="text-success-ink" strokeWidth={3.5} /> : undefined,
        }))}
      />

      <div className="space-y-2">
        {showLoad && (
          <BigValue
            id={`set-${item.id}-${setIndex}-weight`}
            value={set.weight}
            suggested={suggestion?.weight}
            unit="kg"
            decimal
            step={WEIGHT_STEP}
            label={ts.setWeightLabel.replace("{{n}}", number)}
            onChange={(v) => onChange("weight", v)}
            onStep={(d) => onStep("weight", d)}
          />
        )}
        {timed ? (
          <Card className="relative overflow-hidden rounded-[28px] py-3 text-center" role="timer">
            <span
              aria-hidden
              className="absolute inset-0 origin-left bg-primary/20 transition-transform duration-300 ease-linear"
              style={{ transform: `scaleX(${holdEndsAt ? Math.min(1, 1 - (holdEndsAt - now) / (holdSeconds * 1000)) : 0})` }}
            />
            <span className="relative font-display text-5xl font-extrabold tabular-nums">{formatHold(holdLeft)}</span>
          </Card>
        ) : holdSeconds ? null : (
          <BigValue
            id={`set-${item.id}-${setIndex}-reps`}
            value={set.reps}
            suggested={suggestion?.reps}
            unit="reps"
            step={1}
            label={ts.setRepsLabel.replace("{{n}}", number)}
            onChange={(v) => onChange("reps", v)}
            onStep={(d) => onStep("reps", d)}
          />
        )}
        {previousText && !set.completed && (
          <p className="text-center text-sm text-muted-foreground">
            {ts.lastTime}: <span className="font-semibold tabular-nums text-foreground">{previousText}</span>
          </p>
        )}
      </div>

      {set.completed ? (
        <div className="flex gap-2">
          <Button type="button" variant="outline" onClick={onToggleComplete} className="!h-14 flex-1 rounded-full !text-base font-bold">
            {ts.undoSet}
          </Button>
          {onBackToCurrent && (
            <Button type="button" onClick={onBackToCurrent} className="!h-14 flex-1 rounded-full !text-base font-bold">
              {ts.backToCurrent}
            </Button>
          )}
        </div>
      ) : timed ? (
        <div className="flex gap-2">
          {!holdEndsAt && (
            <Button type="button" variant="outline" aria-label={ts.finishSet.replace("{{n}}", number)} onClick={onToggleComplete} className="!h-14 !w-14 shrink-0 rounded-full !px-0 [&_svg]:!size-6">
              <Check />
            </Button>
          )}
          <Button
            type="button"
            variant={holdEndsAt ? "outline" : "default"}
            onClick={() => {
              if (holdEndsAt) return setHoldEndsAt(null);
              onHoldStart();
              setNow(Date.now());
              setHoldEndsAt(Date.now() + holdSeconds * 1000);
            }}
            className="!h-14 min-w-0 flex-1 rounded-full !text-lg font-bold [&_svg]:!size-5"
          >
            {holdEndsAt ? <Square className="fill-current" /> : <Play className="fill-current" />}
            {holdEndsAt ? ts.stop : ts.startSet.replace("{{n}}", number)}
          </Button>
        </div>
      ) : (
        <Button type="button" onClick={onToggleComplete} className="!h-14 w-full rounded-full !text-lg font-bold [&_svg]:!size-6">
          <Check strokeWidth={3} />
          {ts.finishSet.replace("{{n}}", number)}
        </Button>
      )}

      <ResponsiveModal open={howTo} onOpenChange={setHowTo} title={name}>
        <div className="space-y-4">
          <ExerciseMedia
            media={media}
            alt={name}
            playing
            className={cn("w-full rounded-2xl", !media.animation && !media.gif && media.frames.length < 2 && media.videoId ? "aspect-video" : "aspect-square max-h-[45dvh]")}
          />
          {item.notes?.trim() && <p className="rounded-2xl bg-primary/10 px-3 py-2 text-sm whitespace-pre-wrap">{item.notes}</p>}
          {instructions && <p className="text-base leading-relaxed whitespace-pre-wrap">{instructions}</p>}
        </div>
      </ResponsiveModal>
    </div>
  );
}

import { Button } from "@/components/glass/AppButton";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import type { ReactNode } from "react";

const RADIUS = 46;
const LENGTH = 2 * Math.PI * RADIUS;

interface Props {
  remainingSec: number;
  durationSec: number;
  /** The set just done, e.g. "20 kg × 10" */
  done?: string;
  isRecord?: boolean;
  next: { thumb: ReactNode; title: string; detail: string };
  onAdjust: (deltaSec: number) => void;
  onSkip: () => void;
}

/** The rest between sets: a clock to read from the floor, and what comes next. */
export function RestFocus({ remainingSec, durationSec, done, isRecord, next, onAdjust, onSkip }: Props) {
  const { t } = useLanguage();
  const ts = t.athlete.session;
  const fraction = Math.min(1, Math.max(0, remainingSec / Math.max(1, durationSec)));
  const clock = `${Math.floor(remainingSec / 60)}:${String(remainingSec % 60).padStart(2, "0")}`;

  return (
    <div className="mx-auto flex h-full min-h-fit w-full max-w-lg flex-col overflow-clip gap-4 px-4 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <div className="flex h-9 items-center justify-center gap-2">
        {done && <span className="rounded-full bg-success/15 px-3 py-1.5 text-sm font-semibold tabular-nums text-success-ink">✓ {done}</span>}
        {isRecord && <span className="rounded-full bg-primary px-3 py-1.5 text-sm font-bold text-primary-foreground">{ts.personalRecord}</span>}
      </div>

      <div className="flex min-h-0 flex-1 items-center justify-center" role="timer" aria-label={`${ts.rest} ${clock}`}>
        <div className="relative aspect-square h-full max-h-72">
          <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90" aria-hidden>
            <circle cx="50" cy="50" r={RADIUS} className="fill-none stroke-foreground/10" strokeWidth="6" />
            <circle
              cx="50"
              cy="50"
              r={RADIUS}
              className="fill-none stroke-primary transition-[stroke-dashoffset] duration-1000 ease-linear"
              strokeWidth="6"
              strokeLinecap="round"
              strokeDasharray={LENGTH}
              strokeDashoffset={LENGTH * (1 - fraction)}
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-sm font-medium text-muted-foreground">{ts.rest}</span>
            <span className="font-display text-6xl font-extrabold leading-tight tabular-nums">{clock}</span>
          </div>
        </div>
      </div>

      <div className="flex justify-center gap-3">
        <Button type="button" variant="outline" aria-label={ts.restSubtract} onClick={() => onAdjust(-15)} className="!h-12 w-24 rounded-full !text-base font-bold tabular-nums">−15</Button>
        <Button type="button" variant="outline" aria-label={ts.restAdd} onClick={() => onAdjust(15)} className="!h-12 w-24 rounded-full !text-base font-bold tabular-nums">+15</Button>
      </div>

      <Card className="flex items-center gap-3 rounded-[28px] p-3">
        {next.thumb}
        <div className="min-w-0">
          <p className="text-sm text-muted-foreground">{ts.upNext}</p>
          <p className="truncate font-semibold">{next.title}</p>
          <p className="truncate text-sm tabular-nums text-muted-foreground">{next.detail}</p>
        </div>
      </Card>

      <Button type="button" onClick={onSkip} className="!h-14 w-full rounded-full !text-lg font-bold">
        {ts.skipRest}
      </Button>
    </div>
  );
}

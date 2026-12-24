import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ExerciseThumb, exerciseMedia } from "@/components/athlete/session/ExerciseMedia";
import { sportKey } from "@/components/timeline/sport";
import { PlanViz } from "@/components/timeline/workout-viz/PlanViz";
import { vizModelFromWorkout } from "@/components/timeline/workout-viz/planModel";
import { useLanguage } from "@/contexts/LanguageContext";
import { paintSport } from "@/lib/postImages";
import { cn } from "@/lib/utils";
import type { Workout } from "@/types/workout";

/** Below this the picture is a sliver; the poster needs more for its numbers */
const MIN_ART = 56;
const MIN_POSTER = 205;

/**
 * The picture on the Today card. It takes the height the screen has left, so the Home always ends
 * at the bottom bar. Where little is left it gives way to `fallback` (or nothing) instead of
 * making the page scroll. Measured here because Chrome gets a container query wrong in a growing box.
 */
export function ArtBox({ children, fallback, className, style }: { children: ReactNode; fallback?: ReactNode; className?: string; style?: CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const [room, setRoom] = useState(true);
  const min = fallback ? MIN_POSTER : MIN_ART;

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return;
    const measure = () => setRoom(box.clientHeight >= min);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(box);
    return () => observer.disconnect();
  }, [min]);

  return (
    <div ref={ref} className="relative flex max-h-88 flex-1 flex-col justify-center">
      {room ? (
        <div className={cn("absolute inset-x-0 bottom-0 top-4", className)} style={style}>
          {children}
        </div>
      ) : (
        fallback
      )}
    </div>
  );
}

/** The workout in one look: its exercises, or the shape of its stages, or its sport */
export function WorkoutArt({ workout }: { workout: Workout }) {
  const { t } = useLanguage();

  const exercises = (workout.type === "strength" ? (workout.exercises ?? []) : []).map((item) => exerciseMedia(item)).filter((m) => m.still);
  if (exercises.length) {
    const shown = exercises.slice(0, 3);
    const more = (workout.exercises?.length ?? 0) - shown.length;
    return (
      <ArtBox>
        <div aria-hidden className="absolute inset-0 flex gap-2">
          {shown.map((media, i) => (
            <span key={i} className="relative min-w-0 flex-1">
              <ExerciseThumb media={media} className="!h-full !w-full rounded-2xl" />
              {more > 0 && i === shown.length - 1 && (
                <span className="absolute bottom-2 right-2 rounded-full bg-black/70 px-2 py-0.5 text-xs font-bold text-white">+{more}</span>
              )}
            </span>
          ))}
        </div>
      </ArtBox>
    );
  }

  if (vizModelFromWorkout(workout)) {
    return (
      <ArtBox>
        <PlanViz
          workout={workout}
          label={t.athlete.workoutView.stagesChart.replace("{{n}}", String(workout.stages?.length ?? 0))}
          className="absolute inset-0 !h-full"
        />
      </ArtBox>
    );
  }

  return <SportArt type={workout.type} />;
}

/** One steady stage, or exercises without pictures: the sport's lines from the poster, in its colour */
function SportArt({ type }: { type: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const sport = sportKey(type);

  useLayoutEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const observer = new ResizeObserver(([{ contentRect: { width, height } }]) => {
      if (width && height) paintSport(canvas, width, height, sport, getComputedStyle(canvas).color);
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [sport]);

  return (
    <ArtBox className="overflow-hidden rounded-2xl" style={{ backgroundColor: `hsl(var(--sport-${sport}) / 0.16)` }}>
      <canvas ref={ref} aria-hidden className="absolute inset-0 h-full w-full opacity-70" style={{ color: `hsl(var(--sport-${sport}))` }} />
    </ArtBox>
  );
}

const STARS = [[40, 34, 1.6], [92, 74, 1.1], [128, 24, 1.3], [176, 58, 1.8], [30, 92, 1.2], [214, 28, 1.1], [150, 98, 1.2], [318, 88, 1.4], [306, 22, 1.1]];

/** Rest day: a quiet night sky */
export const RestArt = () => (
  <ArtBox className="overflow-hidden rounded-2xl bg-linear-to-b from-[#1b2440] to-[#3a3f63]">
    <svg aria-hidden viewBox="0 0 340 120" preserveAspectRatio="xMaxYMid slice" className="absolute inset-0 h-full w-full">
      {STARS.map(([x, y, r]) => (
        <circle key={`${x}-${y}`} cx={x} cy={y} r={r} fill="#fff" opacity={0.75} />
      ))}
      <path d="M268 34a28 28 0 1 0 22 44 23 23 0 0 1-22-44Z" fill="#f0d9a8" />
    </svg>
  </ArtBox>
);

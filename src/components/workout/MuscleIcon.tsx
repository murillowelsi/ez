import type { MuscleGroup } from "@/types/exercise";
import { cn } from "@/lib/utils";

type Part = "shoulders" | "torso" | "core" | "arms" | "forearms" | "hips" | "thighs" | "calves";

const PARTS: Record<MuscleGroup, Part[]> = {
  chest: ["torso"],
  back: ["torso", "core"],
  shoulders: ["shoulders"],
  biceps: ["arms"],
  triceps: ["arms"],
  forearms: ["forearms"],
  core: ["core"],
  glutes: ["hips"],
  quadriceps: ["thighs"],
  hamstrings: ["thighs"],
  calves: ["calves"],
  fullBody: ["shoulders", "torso", "core", "arms", "forearms", "hips", "thighs", "calves"],
};

/** x, y, width, height of each piece of the figure; limbs come in pairs */
const SHAPES: Record<Part, [number, number, number, number][]> = {
  shoulders: [[6.3, 5.9, 2.5, 2.6], [15.2, 5.9, 2.5, 2.6]],
  torso: [[9.1, 5.9, 5.8, 3.7]],
  core: [[9.6, 9.9, 4.8, 3.1]],
  arms: [[5.9, 8.8, 2.2, 3.5], [15.9, 8.8, 2.2, 3.5]],
  forearms: [[5.4, 12.6, 1.9, 3.5], [16.7, 12.6, 1.9, 3.5]],
  hips: [[9.1, 13.3, 5.8, 2.2]],
  thighs: [[9.1, 15.8, 2.7, 4], [12.2, 15.8, 2.7, 4]],
  calves: [[9.4, 20.1, 2.1, 3.4], [12.5, 20.1, 2.1, 3.4]],
};

/** A small figure with the worked muscles lit; stands in for an exercise without a photo */
export function MuscleIcon({ muscles, className }: { muscles: MuscleGroup[]; className?: string }) {
  const lit = new Set(muscles.flatMap((m) => PARTS[m] ?? []));
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden className={cn("text-sport-strength", className)}>
      <circle cx="12" cy="3.1" r="2.1" opacity={0.3} />
      {(Object.keys(SHAPES) as Part[]).map((part) =>
        SHAPES[part].map(([x, y, width, height]) => (
          <rect key={`${part}-${x}`} x={x} y={y} width={width} height={height} rx={Math.min(width, height) / 2.4} opacity={lit.has(part) ? 1 : 0.3} />
        ))
      )}
    </svg>
  );
}

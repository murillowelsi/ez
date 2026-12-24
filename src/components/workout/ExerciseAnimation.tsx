import { useState } from "react";
import { cn } from "@/lib/utils";
import { openRepsLoop, openRepsStill } from "@/data/openReps";

/** Light in both themes, like the photos: the figure's shorts and the equipment are dark */
export const ANIMATION_BACKDROP = "bg-neutral-100 dark:bg-neutral-200";

/**
 * An OpenReps loop. The still holds the place until the whole loop is in, and
 * stays for people who asked for less motion or when the loop can't be loaded.
 */
export function ExerciseAnimation({ id, alt, className }: { id: string; alt: string; className?: string }) {
  const [playing, setPlaying] = useState(false);
  const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  return (
    <div className={cn("relative overflow-hidden", ANIMATION_BACKDROP, className)}>
      <img
        src={openRepsStill(id)}
        alt={alt}
        className={cn("absolute inset-0 h-full w-full object-contain", playing && "opacity-0")}
      />
      {!still && (
        <img
          key={id}
          src={openRepsLoop(id)}
          alt=""
          onLoad={() => setPlaying(true)}
          className={cn("absolute inset-0 h-full w-full object-contain", !playing && "opacity-0")}
        />
      )}
    </div>
  );
}

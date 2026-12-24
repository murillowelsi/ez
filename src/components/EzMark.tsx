import { EZ_LETTERS } from "@/lib/ezLetters";
import { cn } from "@/lib/utils";

/** The EZ logo: the letters cut out in dark on a gold plate, the same in the light and dark themes */
export function EzMark({ className, title }: { className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 152 128"
      className={cn("h-8 w-auto shrink-0", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      <rect width="152" height="128" rx="28" className="fill-primary" />
      <path transform="translate(25.4 32.75) scale(0.625)" d={EZ_LETTERS} fill="#161718" />
    </svg>
  );
}

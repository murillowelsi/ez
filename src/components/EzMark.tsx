import { cn } from "@/lib/utils";

/** Letters on a 162 x 100 box. If they change, change scripts/make-icons.py too (app and browser icons). */
const LETTERS = "M0 0h70v23H26v14.5h34v23H26V77h44v23H0ZM82 0h80v23l-43 54h43v23H82V77l43-54H82Z";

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
      <path transform="translate(25.4 32.75) scale(0.625)" d={LETTERS} fill="#161718" />
    </svg>
  );
}

import type { CSSProperties, ReactNode } from "react";

interface Props {
  /** Colour token of the mark and the label ("--sport-run") */
  accent: string;
  icon: ReactNode;
  /** What it is: the sport, or where the day stands */
  label: ReactNode;
  /** Day, time or a link, at the end of the label's line */
  right?: ReactNode;
  title: string;
  titleAs?: "h1" | "h2";
  meta?: ReactNode;
}

/**
 * Top of a workout card: a solid mark in the sport's colour (the same mark the week uses for its
 * days), with label, name and numbers beside it as one block.
 */
export function CardHeading({ accent, icon, label, right, title, titleAs: Heading = "h2", meta }: Props) {
  return (
    <div className="flex items-start gap-3" style={{ "--heading": `hsl(var(${accent}))` } as CSSProperties}>
      <span aria-hidden className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-(--heading) text-background [&>svg]:h-[25px] [&>svg]:w-[25px]">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2 text-[13px]">
          {/* Darker on the light theme, where the bright sport colours are hard to read */}
          <span className="min-w-0 truncate font-semibold text-[color-mix(in_oklab,var(--heading),black_38%)] dark:text-(--heading)">{label}</span>
          {right && <span className="ml-auto shrink-0 font-medium text-muted-foreground first-letter:uppercase">{right}</span>}
        </div>
        <Heading className="font-display text-xl font-extrabold leading-tight text-balance wrap-break-word">{title}</Heading>
        {meta && <p className="mt-1 text-sm text-muted-foreground">{meta}</p>}
      </div>
    </div>
  );
}

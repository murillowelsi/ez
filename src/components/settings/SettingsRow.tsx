import type { LucideIcon } from "lucide-react";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";

interface Props {
  icon: LucideIcon;
  label: string;
  /** Names the control on the right */
  labelId?: string;
  /** Only for what the control itself does not say */
  hint?: ReactNode;
  /** The control on the right */
  children?: ReactNode;
  /** The control is a switch: a press anywhere on the row turns it */
  onToggle?: () => void;
  /** Makes the whole row open something, with a chevron */
  onClick?: () => void;
}

/** One option in the settings block: icon and name on the left, its control on the right */
export function SettingsRow({ icon: Icon, label, labelId, hint, children, onToggle, onClick }: Props) {
  const content = (
    <>
      <Icon className="size-5 shrink-0 text-muted-foreground" aria-hidden />
      <span className="min-w-0 flex-1">
        <span id={labelId} className="block text-base font-medium">{label}</span>
        {hint && <span className="block text-caption">{hint}</span>}
      </span>
      {children}
    </>
  );
  const row = "flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left";

  if (!onClick) {
    return (
      <div
        className={`${row} ${onToggle ? "cursor-pointer" : ""}`}
        // The switch answers for itself, to the keyboard and to screen readers too
        onClick={onToggle && ((e) => !(e.target as Element).closest("button, a, input") && onToggle())}
      >
        {content}
      </div>
    );
  }
  return (
    <button type="button" onClick={onClick} className={`${row} rounded-3xl outline-hidden transition-colors hover:bg-foreground/5 focus-visible:ring-2 focus-visible:ring-primary`}>
      {content}
      <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
    </button>
  );
}

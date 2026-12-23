import { GlassSurface } from "@/components/glass/GlassSurface";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";

interface ListItemCardProps {
  icon?: React.ReactNode;
  iconClassName?: string;
  iconStyle?: React.CSSProperties;
  title: React.ReactNode;
  titleClassName?: string;
  subtitle?: React.ReactNode;
  right?: React.ReactNode;
  /** Renders outside the clickable area (e.g. a delete button) */
  actions?: React.ReactNode;
  onClick?: () => void;
  to?: string;
  className?: string;
  /** p-3 icon p-2/rounded-lg variant for use inside card sections */
  compact?: boolean;
}

export function ListItemCard({
  icon,
  iconClassName,
  iconStyle,
  title,
  titleClassName,
  subtitle,
  right,
  actions,
  onClick,
  to,
  className,
  compact = false,
}: ListItemCardProps) {
  const iconEl = icon ? (
    <div
      className={cn(
        "shrink-0 flex items-center justify-center",
        compact ? "p-2 rounded-lg" : "p-2.5 rounded-xl",
        iconClassName
      )}
      style={iconStyle}
    >
      {icon}
    </div>
  ) : null;

  const textEl = (
    <div className="flex-1 min-w-0">
      <p className={cn("font-semibold truncate text-sm", titleClassName)}>{title}</p>
      {subtitle != null && (
        <div className="text-xs text-muted-foreground mt-0.5">{subtitle}</div>
      )}
    </div>
  );

  const rightEl = right ? <div className="shrink-0">{right}</div> : null;

  // Variant with separate actions outside the click target (e.g. delete button)
  if (actions) {
    const innerContent = (
      <>
        {iconEl}
        {textEl}
        {rightEl}
      </>
    );
    const inner = to ? (
      <Link to={to} className="flex flex-1 items-center gap-3 min-w-0">
        {innerContent}
      </Link>
    ) : (
      <button onClick={onClick} className="flex flex-1 items-center gap-3 min-w-0 text-left">
        {innerContent}
      </button>
    );
    return (
      <GlassSurface
        className={cn(
          "flex min-w-0 items-center rounded-xl border bg-card hover:border-primary/50 hover:shadow-md transition-all",
          compact ? "p-3 pr-2" : "p-4 pr-2",
          className
        )}
      >
        {inner}
        {actions}
      </GlassSurface>
    );
  }

  const shellClass = cn(
    "rounded-xl border bg-card hover:border-primary/50 hover:shadow-md transition-all",
    className
  );
  const rowClass = cn("flex w-full items-center gap-3 text-left", compact ? "p-3" : "p-4");
  const content = (
    <>
      {iconEl}
      {textEl}
      {rightEl}
    </>
  );

  return (
    <GlassSurface className={shellClass}>
      {to ? (
        <Link to={to} className={rowClass}>{content}</Link>
      ) : onClick ? (
        <button onClick={onClick} className={rowClass}>{content}</button>
      ) : (
        <div className={rowClass}>{content}</div>
      )}
    </GlassSurface>
  );
}

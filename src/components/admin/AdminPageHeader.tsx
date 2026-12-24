import { GlassButton } from "@/components/liquid-glass";
import { GlassFab } from "@/components/glass/GlassFab";
import { cn } from "@/lib/utils";
import type { LucideIcon } from "lucide-react";
import { Plus } from "lucide-react";
import { ReactNode } from "react";

interface AdminPageHeaderProps {
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void; icon?: LucideIcon };
  actions?: ReactNode;
  /** Search and filters: on desktop they share the line with the action */
  toolbar?: ReactNode;
  /** Custom FAB content for mobile (e.g. a DropdownMenu). Overrides default action FAB. */
  mobileFab?: ReactNode;
}

export function AdminPageHeader({ title, description, action, actions, toolbar, mobileFab }: AdminPageHeaderProps) {
  const ActionIcon = action?.icon;

  return (
    <>
      <div className={cn("flex items-center justify-between gap-3", (description || action || actions || toolbar) && "mb-3 md:mb-4", !toolbar && "max-sm:hidden")}>
        <div className={cn("hidden md:block", toolbar && "md:contents md:[&>p]:hidden")}>
          {/* The top bar already shows the title; kept here for screen readers */}
          <h1 className="sr-only">{title}</h1>
          {description && (
            <p className="text-sm text-muted-foreground mt-0.5">{description}</p>
          )}
        </div>
        {toolbar && <div className="flex min-w-0 flex-1 flex-col gap-3 md:flex-row md:items-center">{toolbar}</div>}
        {/* Desktop only */}
        {action && (
          <GlassButton
            material="tinted"
            onClick={action.onClick}
            className="ml-auto !hidden bg-primary text-primary-foreground sm:!inline-flex"
            icon={ActionIcon && <ActionIcon />}
            iconPosition="start"
          >
            {action.label}
          </GlassButton>
        )}
        {actions && <div className="ml-auto hidden sm:flex gap-2 w-auto">{actions}</div>}
      </div>

      {/* Mobile FAB — bottom-right, above the bottom bar */}
      {mobileFab ? (
        <div
          className="fixed right-4 z-30 sm:hidden"
          style={{ bottom: "calc(5.75rem + env(safe-area-inset-bottom))" }}
        >
          {mobileFab}
        </div>
      ) : action ? (
        <GlassFab label={action.label} onClick={action.onClick} icon={ActionIcon ?? Plus} />
      ) : null}
    </>
  );
}

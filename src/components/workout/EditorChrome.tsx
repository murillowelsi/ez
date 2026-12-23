import { BackButton } from "@/components/BackButton";
import { AlertTriangle, CalendarPlus, Loader2 } from "lucide-react";
import { GlassButton, GlassTabs } from "@/components/liquid-glass";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import type { IssueCode, WorkoutIssue } from "@/lib/validateWorkout";

interface SaveProps {
  dirty: boolean;
  isNew: boolean;
}

/** "Not saved yet", "Unsaved changes" or "Saved" */
export function SaveState({ dirty, isNew, className }: SaveProps & { className?: string }) {
  const te = useLanguage().t.admin.workoutEditor;
  return (
    <span role="status" className={cn("shrink-0 text-xs", dirty ? "font-semibold text-warning-ink" : "text-muted-foreground", className)}>
      {dirty ? (isNew ? te.newDraft : te.unsaved) : te.saved}
    </span>
  );
}

interface ActionProps {
  dirty: boolean;
  saving: boolean;
  /** An error the coach must fix first */
  blocked?: boolean;
  /** Only for a saved workout */
  onAssign?: () => void;
  onSave: () => void;
  /** On every button, to size them for the row they sit in */
  buttonClassName?: string;
}

/** Assign and Save, the same in both editors */
export function EditorActions({ dirty, saving, blocked = false, onAssign, onSave, buttonClassName }: ActionProps) {
  const { t } = useLanguage();
  const te = t.admin.workoutEditor;
  return (
    <>
      {onAssign && (
        <GlassButton
          className={cn("!h-11 max-sm:w-11 max-sm:!px-0", buttonClassName)}
          icon={<CalendarPlus />}
          iconPosition="start"
          aria-label={te.assign}
          onClick={onAssign}
          disabled={dirty}
        >
          <span className="max-sm:hidden">{te.assign}</span>
        </GlassButton>
      )}
      <GlassButton
        material="tinted"
        className={cn("!h-11 bg-primary text-primary-foreground", buttonClassName)}
        onClick={onSave}
        disabled={saving || blocked || !dirty}
        title={blocked ? te.fixToSave : undefined}
      >
        {saving && <Loader2 className="h-4 w-4 animate-spin" />}
        {t.workout.editor.saveWorkout}
      </GlassButton>
    </>
  );
}

/** The step editor's bar (WE-2): ← Workouts · save state · Assign · Save */
export function EditorBar({ isNew, onBack, ...actions }: SaveProps & ActionProps & { onBack: () => void }) {
  const { t } = useLanguage();
  return (
    <div className="flex h-16 items-center gap-2">
      <BackButton onClick={onBack} label={t.admin.nav.workouts} className="mr-auto" />
      <SaveState dirty={actions.dirty} isNew={isNew} className="mr-1 hidden sm:block" />
      <EditorActions {...actions} />
    </div>
  );
}

/** Shown only when something is missing (WE-4); errors first, each with "Open" when it points at a step */
export function IssuesBanner({ issues, onOpen }: { issues: WorkoutIssue[]; onOpen?: (id: string) => void }) {
  const { t } = useLanguage();
  const ti = t.admin.workoutEditor.issues as Record<IssueCode, string>;
  if (!issues.length) return null;
  // Group repeated warnings ("3 steps without a target")
  const groups = new Map<IssueCode, WorkoutIssue[]>();
  for (const i of issues) groups.set(i.code, [...(groups.get(i.code) ?? []), i]);
  const ordered = [...groups.entries()].sort(([, a], [, b]) => (a[0].level === b[0].level ? 0 : a[0].level === "error" ? -1 : 1));
  const hasError = issues.some((i) => i.level === "error");
  return (
    <div
      role={hasError ? "alert" : "status"}
      className={cn("rounded-2xl border px-3 py-2.5 text-sm", hasError ? "border-destructive-ink/40 bg-destructive/10" : "border-warning/40 bg-warning/10")}
    >
      <ul className="space-y-1">
        {ordered.map(([code, list]) => (
          <li key={code} className="flex items-center gap-2">
            <AlertTriangle className={cn("h-4 w-4 shrink-0", list[0].level === "error" ? "text-destructive-ink" : "text-warning-ink")} aria-hidden />
            <span className="min-w-0 flex-1">{ti[code].replace("{{n}}", String(list.length))}</span>
            {onOpen && list[0].stageId && (
              <button type="button" onClick={() => onOpen(list[0].stageId!)} className="min-h-9 shrink-0 px-1 font-semibold text-primary-ink">
                {t.admin.workoutEditor.fixAction}
              </button>
            )}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function LeaveConfirm({ open, onLeave, onStay }: { open: boolean; onLeave: () => void; onStay: () => void }) {
  const { t } = useLanguage();
  const te = t.admin.workoutEditor;
  return (
    <ResponsiveConfirm
      open={open}
      onOpenChange={(o) => !o && onStay()}
      title={te.leaveTitle}
      description={te.leaveDescription}
      confirmLabel={te.leaveConfirm}
      cancelLabel={te.stay}
      destructive
      onConfirm={onLeave}
    />
  );
}

/** Edit / Preview on phones (WE-1); the caller hides it where the preview has its own column */
export function EditorTabs({ tab, onTab }: { tab: "edit" | "preview"; onTab: (t: "edit" | "preview") => void }) {
  const { t } = useLanguage();
  const te = t.admin.workoutEditor;
  return (
    <GlassTabs
      size="lg"
      aria-label={te.previewTitle}
      value={tab}
      onValueChange={onTab}
      options={[
        { value: "edit", label: te.tabEdit },
        { value: "preview", label: te.tabPreview },
      ]}
      className="!flex w-full [&>:not(canvas):not(svg)]:flex-1"
    />
  );
}

/** Creating a workout the library already has: use that one, or create it anyway */
export function TwinConfirm({ twin, onCancel, onUse, onCreate }: {
  twin: { name: string } | null;
  onCancel: () => void;
  onUse: () => void;
  onCreate: () => void;
}) {
  const { t } = useLanguage();
  const tq = t.admin.quick;
  return (
    <ResponsiveConfirm
      open={!!twin}
      onOpenChange={(open) => !open && onCancel()}
      title={tq.twinTitle}
      description={tq.twinDescription.replace("{{name}}", twin?.name ?? "")}
      confirmLabel={tq.useExisting}
      alternative={{ label: tq.createAnyway, onClick: onCreate }}
      onConfirm={onUse}
    />
  );
}

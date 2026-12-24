import { fill } from "@/lib/plural";
import { BackButton } from "@/components/BackButton";
import { AlertTriangle, CalendarPlus, Loader2 } from "lucide-react";
import { GlassButton, GlassTabs } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { Textarea } from "@/components/ui/textarea";
import { EDITOR_SPLIT } from "@/hooks/use-editor-split";
import { useIsMobile } from "@/hooks/use-mobile";
import type { Ref } from "react";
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
          className={cn("max-sm:w-11 max-sm:!px-0", buttonClassName)}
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
        className={cn("bg-primary text-primary-foreground", buttonClassName)}
        onClick={onSave}
        disabled={saving || blocked || !dirty}
        title={blocked ? te.fixToSave : undefined}
      >
        {/* On top of the label, so the button keeps its width */}
        {saving && <Loader2 className="absolute inset-0 m-auto h-4 w-4 animate-spin" />}
        <span className={cn(saving && "opacity-0")}>{t.workout.editor.saveWorkout}</span>
      </GlassButton>
    </>
  );
}

/** Back, name, save state, Assign and Save: the top of both editors. Wide screens line it up with the two columns below. */
export function EditorHeader({ isNew, onBack, name, onName, namePlaceholder, nameRef, split, ...actions }: SaveProps & ActionProps & {
  onBack: () => void;
  name: string;
  onName: (name: string) => void;
  namePlaceholder: string;
  nameRef?: Ref<HTMLInputElement>;
  split: boolean;
}) {
  const { t } = useLanguage();
  const isMobile = useIsMobile();
  const state = <SaveState dirty={actions.dirty} isNew={isNew} />;
  const nameField = (
    <GlassInput
      ref={nameRef}
      size="lg"
      clearable={false}
      className="w-full min-w-0 md:w-auto md:flex-1"
      inputClassName="font-semibold"
      value={name}
      onChange={(e) => onName(e.target.value)}
      placeholder={namePlaceholder}
      aria-label={t.workout.editor.workoutName}
      end={isMobile ? undefined : state}
    />
  );
  return (
    <>
      <div className={cn("shrink-0", split ? EDITOR_SPLIT : "flex items-center gap-3")}>
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <BackButton onClick={onBack} label={t.admin.nav.workouts} className="!h-12 w-12 shrink-0" />
          {isMobile ? state : nameField}
        </div>
        <div className={cn("flex items-center gap-2", split && "pl-4")}>
          <EditorActions {...actions} buttonClassName={cn("!h-12 max-sm:min-w-12", split && "flex-1")} />
        </div>
      </div>
      {isMobile && nameField}
    </>
  );
}

/** The workout's note for the athlete: one line that grows with the text */
export function EditorNotes({ value, onChange }: { value: string; onChange: (notes: string) => void }) {
  const te = useLanguage().t.workout.editor;
  return (
    <Textarea
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={te.instructionsForAthlete}
      placeholder={te.instructionsForAthlete}
      rows={1}
      className="field-sizing-content min-h-12 resize-none"
    />
  );
}

/** Shown only when something is missing (WE-4); errors first, each with "Open" when it points at a step */
export function IssuesBanner({ issues, onOpen }: { issues: WorkoutIssue[]; onOpen?: (id: string) => void }) {
  const { t } = useLanguage();
  const ti = t.admin.workoutEditor.issues as Record<IssueCode, string>;
  // Nothing in it yet: the buttons to add steps already say so
  const empty: IssueCode[] = ["noStages", "noExercises"];
  issues = issues.filter((i) => !empty.includes(i.code));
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
            <span className="min-w-0 flex-1">{fill(ti[code], { n: list.length })}</span>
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

import { ModalActions } from "@/components/ui/modal-actions";
import { GlassButton } from "@/components/liquid-glass";
import { toast } from "@/hooks/use-toast";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import {
  addAthleteNote,
  deleteAthleteNote,
  subscribeToAthleteNotes,
  updateAthleteNote,
  type AthleteNote,
  type NoteColor,
} from "@/services/athleteRecordsService";
import { Check, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

const MAX_CHARS = 200;

/** Hue and saturation of each paper; "plain" has none */
const PAPERS: Record<NoteColor, string | null> = {
  plain: null,
  yellow: "45 90% 50%",
  green: "145 55% 45%",
  blue: "212 80% 55%",
  pink: "338 75% 58%",
};
const COLORS = Object.keys(PAPERS) as NoteColor[];

const paperStyle = (color: NoteColor) =>
  PAPERS[color]
    ? { backgroundColor: `hsl(${PAPERS[color]} / 0.16)`, borderColor: `hsl(${PAPERS[color]} / 0.32)` }
    : undefined;
const PAPER = "rounded-2xl border border-foreground/10 bg-foreground/[0.05]";

/** The coach's private notes about one athlete: short cards on a board, like Google Keep */
export const AthleteNotes = ({ athleteId }: { athleteId: string }) => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const tr = t.admin.athletes.record;

  const [notes, setNotes] = useState<AthleteNote[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [text, setText] = useState("");
  const [color, setColor] = useState<NoteColor>("plain");
  const [editing, setEditing] = useState<AthleteNote | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(
    () =>
      subscribeToAthleteNotes(athleteId, setNotes, (error) => {
        console.error("Error loading athlete notes:", error);
        setFailed(true);
      }),
    [athleteId]
  );

  const run = async (action: () => Promise<unknown>, onDone: () => void) => {
    setSaving(true);
    try {
      await action();
      onDone();
    } catch (error) {
      console.error("Error saving athlete note:", error);
      toast({ title: t.common.error, description: tr.saveError, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const add = () => {
    if (!user || !text.trim() || saving) return;
    run(
      () => addAthleteNote(athleteId, { text: text.trim(), color }, user.uid),
      () => {
        setText("");
        setColor("plain");
      }
    );
  };

  if (failed) return <p className="text-sm text-destructive">{tr.loadError}</p>;

  return (
    <>
      <div className={cn(PAPER, "shrink-0 p-3 transition-colors focus-within:border-foreground/25")} style={paperStyle(color)}>
        <textarea
          value={text}
          rows={text ? 3 : 1}
          maxLength={MAX_CHARS}
          aria-label={tr.newNote}
          placeholder={tr.newNote}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) add();
          }}
          className="block w-full resize-none border-0 bg-transparent px-1 text-base leading-relaxed outline-hidden placeholder:text-muted-foreground md:text-sm"
        />
        {text && (
          <div className="mt-2 flex items-center gap-2">
            <ColorDots value={color} onChange={setColor} />
            <Counter length={text.length} />
            <GlassButton size="sm" disabled={saving || !text.trim()} onClick={add}>{tr.addNote}</GlassButton>
          </div>
        )}
      </div>

      <div className="min-h-0 md:flex-1 md:overflow-y-auto">
        {notes?.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">{tr.noNotes}</p>}
        <div className="columns-2 gap-2.5 xl:columns-3">
          {notes?.map((note) => (
            <button
              key={note.id}
              type="button"
              onClick={() => setEditing(note)}
              className={cn(
                PAPER,
                "mb-2.5 block w-full break-inside-avoid p-3 text-left transition-[filter] hover:brightness-125 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
              )}
              style={paperStyle(note.color)}
            >
              <span className="block whitespace-pre-wrap text-sm leading-relaxed wrap-anywhere">{note.text}</span>
              {note.createdAt && (
                <span className="mt-2 block text-[11px] text-muted-foreground">{formatDate(note.createdAt, "short", language)}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveModal
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={tr.editNote}
        size="sm"
      >
        {editing && (
          <div className="space-y-4">
            <div className={cn(PAPER, "p-3")} style={paperStyle(editing.color)}>
              <textarea
                value={editing.text}
                rows={6}
                maxLength={MAX_CHARS}
                aria-label={tr.editNote}
                onChange={(e) => setEditing({ ...editing, text: e.target.value })}
                className="block w-full resize-none border-0 bg-transparent px-1 text-base leading-relaxed outline-hidden"
              />
              <div className="mt-2 flex items-center gap-2">
                <ColorDots value={editing.color} onChange={(next) => setEditing({ ...editing, color: next })} />
                <Counter length={editing.text.length} />
              </div>
            </div>
            <ModalActions>
              <GlassButton
                icon={<Trash2 />}
                iconPosition="start"
                className="!text-destructive dark:!text-red-400"
                disabled={saving}
                onClick={() => run(() => deleteAthleteNote(athleteId, editing.id), () => setEditing(null))}
              >
                {tr.deleteNote}
              </GlassButton>
              <GlassButton
                material="tinted"
                className="bg-primary text-primary-foreground"
                disabled={saving || !editing.text.trim()}
                onClick={() =>
                  user &&
                  run(
                    () => updateAthleteNote(athleteId, editing.id, { text: editing.text.trim(), color: editing.color }, user.uid),
                    () => setEditing(null)
                  )
                }
              >
                {tr.saveNote}
              </GlassButton>
            </ModalActions>
          </div>
        )}
      </ResponsiveModal>
    </>
  );
};

const Counter = ({ length }: { length: number }) => (
  <span className={cn("ml-auto text-xs tabular-nums text-muted-foreground", length >= MAX_CHARS && "font-semibold text-warning-ink")}>
    {length}/{MAX_CHARS}
  </span>
);

const ColorDots = ({ value, onChange }: { value: NoteColor; onChange: (color: NoteColor) => void }) => {
  const { t } = useLanguage();
  const tr = t.admin.athletes.record;
  return (
    <div role="group" aria-label={tr.noteColor} className="flex">
      {COLORS.map((c) => (
        <button
          key={c}
          type="button"
          aria-label={tr.colors[c]}
          aria-pressed={value === c}
          title={tr.colors[c]}
          onClick={() => onChange(c)}
          className="grid h-9 w-8 place-items-center rounded-full focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span
            className={cn("grid h-5 w-5 place-items-center rounded-full border border-foreground/25", value === c && "ring-2 ring-foreground/60")}
            style={PAPERS[c] ? { backgroundColor: `hsl(${PAPERS[c]} / 0.75)` } : undefined}
          >
            {value === c && <Check className="h-3 w-3" aria-hidden />}
          </span>
        </button>
      ))}
    </div>
  );
};

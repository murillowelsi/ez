import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  addPainEntry,
  deletePainEntry,
  saveAthleteNotes,
  subscribeToAthleteNotes,
  subscribeToPainEntries,
  type PainEntry,
} from "@/services/athleteRecordsService";
import { format, parseISO } from "date-fns";
import { Loader2, Lock, Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

const emptyForm = () => ({ date: format(new Date(), "yyyy-MM-dd"), location: "", intensity: "5", details: "" });

const intensityTone = (value: number) =>
  value >= 7
    ? "bg-destructive/15 text-destructive-ink"
    : value >= 4
      ? "bg-warning/15 text-warning-ink"
      : "bg-success/15 text-success-ink";

/** Coach-only notes and pain history of one athlete. */
const AthleteRecord = ({ athleteId }: { athleteId: string }) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const tr = t.admin.athletes.record;

  const [savedNotes, setSavedNotes] = useState<string | null>(null);
  const [draft, setDraft] = useState<string | null>(null); // null = not edited
  const [entries, setEntries] = useState<PainEntry[]>([]);
  const [failed, setFailed] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [savingNotes, setSavingNotes] = useState(false);
  const [adding, setAdding] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<PainEntry | null>(null);

  useEffect(() => {
    const onError = (error: Error) => {
      console.error("Error loading athlete record:", error);
      setFailed(true);
    };
    const unsubNotes = subscribeToAthleteNotes(athleteId, setSavedNotes, onError);
    const unsubPain = subscribeToPainEntries(athleteId, setEntries, onError);
    return () => {
      unsubNotes();
      unsubPain();
    };
  }, [athleteId]);

  const saveError = (error: unknown) => {
    console.error("Error saving athlete record:", error);
    toast({ title: t.common.error, description: tr.saveError, variant: "destructive" });
  };

  const handleSaveNotes = async () => {
    if (draft === null || !user) return;
    setSavingNotes(true);
    try {
      await saveAthleteNotes(athleteId, draft, user.uid);
      setSavedNotes(draft);
      setDraft(null);
      toast({ title: tr.notesSaved });
    } catch (error) {
      saveError(error);
    } finally {
      setSavingNotes(false);
    }
  };

  const handleAddPain = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !form.location.trim() || !form.date) return;
    setAdding(true);
    try {
      await addPainEntry(
        athleteId,
        {
          date: parseISO(form.date),
          location: form.location.trim(),
          intensity: Number(form.intensity),
          details: form.details.trim(),
        },
        user.uid
      );
      setForm(emptyForm());
      setFormOpen(false);
    } catch (error) {
      saveError(error);
    } finally {
      setAdding(false);
    }
  };

  const handleDelete = async () => {
    if (!toDelete) return;
    try {
      await deletePainEntry(athleteId, toDelete.id);
    } catch (error) {
      saveError(error);
    }
    setToDelete(null);
  };

  if (failed) return <p className="text-sm text-destructive">{tr.loadError}</p>;

  const dirty = draft !== null && draft !== savedNotes;
  const openForm = () => {
    setForm(emptyForm());
    setFormOpen(true);
  };

  return (
    <div className="space-y-4">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Lock className="h-3.5 w-3.5 shrink-0" />
        {tr.private}
      </p>

      <Card className="border-border/50">
        <CardContent className="p-4 space-y-2">
          <Label htmlFor="athlete-notes" className="font-semibold text-base">{tr.notesTitle}</Label>
          {/* Disabled until loaded, so an empty box never overwrites saved notes */}
          <Textarea
            id="athlete-notes"
            rows={4}
            className="resize-none border-0 bg-muted/40 leading-relaxed"
            value={draft ?? savedNotes ?? ""}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={tr.notesPlaceholder}
            disabled={savedNotes === null || savingNotes}
          />
          {dirty && (
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={() => setDraft(null)} disabled={savingNotes}>
                {t.common.cancel}
              </Button>
              <Button size="sm" onClick={handleSaveNotes} disabled={savingNotes} className="gap-2">
                {savingNotes && <Loader2 className="h-4 w-4 animate-spin" />}
                {tr.saveNotes}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      <Card className="border-border/50">
        <CardContent className="p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-base">{tr.painTitle}</h3>
            <Button size="sm" onClick={openForm} className="gap-1.5">
              <Plus className="h-4 w-4" />
              {tr.addPain}
            </Button>
          </div>

          {entries.length === 0 ? (
            <p className="rounded-xl border border-dashed border-border/60 py-8 text-center text-sm text-muted-foreground">
              {tr.noPain}
            </p>
          ) : (
            <ul className="space-y-2">
              {entries.map((entry) => (
                <li key={entry.id} className="flex items-start gap-3 rounded-xl bg-muted/30 p-3">
                  <div className={cn("flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-lg", intensityTone(entry.intensity))}>
                    <span className="font-display text-lg font-extrabold leading-none tabular-nums">{entry.intensity}</span>
                    <span className="text-[10px] font-semibold opacity-80">/10</span>
                  </div>
                  <div className="min-w-0 flex-1 self-center">
                    <p className="text-sm font-semibold break-words">{entry.location}</p>
                    <p className="text-xs text-muted-foreground tabular-nums">{format(entry.date, "dd/MM/yyyy")}</p>
                    {entry.details && <p className="mt-1 text-sm text-muted-foreground whitespace-pre-wrap break-words">{entry.details}</p>}
                  </div>
                  <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground hover:text-destructive-ink"
                    aria-label={tr.deletePain} onClick={() => setToDelete(entry)}>
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <ResponsiveModal open={formOpen} onOpenChange={setFormOpen} title={tr.addPain} className="max-w-md">
        <form onSubmit={handleAddPain} className="space-y-4 p-2">
          <div className="space-y-1.5">
            <Label htmlFor="pain-location">{tr.location}</Label>
            <Input id="pain-location" required autoFocus value={form.location} placeholder={tr.locationPlaceholder}
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} />
          </div>
          <fieldset className="space-y-1.5">
            <legend className="mb-1.5 text-sm font-medium">{tr.intensity}</legend>
            <div className="grid grid-cols-6 gap-1 sm:grid-cols-11">
              {Array.from({ length: 11 }, (_, n) => (
                <button
                  key={n}
                  type="button"
                  aria-pressed={form.intensity === String(n)}
                  onClick={() => setForm((f) => ({ ...f, intensity: String(n) }))}
                  className={cn(
                    "h-10 rounded-md text-sm font-semibold tabular-nums transition",
                    form.intensity === String(n) ? cn(intensityTone(n), "ring-2 ring-current") : "bg-muted/50 text-muted-foreground hover:bg-muted"
                  )}
                >
                  {n}
                </button>
              ))}
            </div>
          </fieldset>
          <div className="space-y-1.5">
            <Label htmlFor="pain-date">{tr.date}</Label>
            <Input id="pain-date" type="date" required value={form.date}
              onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))} />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pain-details">{tr.details}</Label>
            <Textarea id="pain-details" rows={3} value={form.details}
              onChange={(e) => setForm((f) => ({ ...f, details: e.target.value }))} />
          </div>
          <Button type="submit" className="w-full gap-2" disabled={adding || !form.location.trim()}>
            {adding && <Loader2 className="h-4 w-4 animate-spin" />}
            {tr.addPain}
          </Button>
        </form>
      </ResponsiveModal>

      <ResponsiveConfirm
        open={toDelete !== null}
        onOpenChange={(open) => { if (!open) setToDelete(null); }}
        title={tr.deletePain}
        description={tr.deleteConfirm}
        confirmLabel={t.common.delete}
        cancelLabel={t.common.cancel}
        onConfirm={handleDelete}
        destructive
      />
    </div>
  );
};

export default AthleteRecord;

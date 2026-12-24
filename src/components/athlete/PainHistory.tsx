import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { GlassButton, GlassSlideToConfirm } from "@/components/liquid-glass";
import { RangeSlider } from "@/components/liquid-glass/controls/RangeSlider";
import { GlassDateReel } from "@/components/liquid-glass/glass-date-reel";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { toast } from "@/hooks/use-toast";
import { Card, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { addPainEntry, deletePainEntry, subscribeToPainEntries, type PainEntry } from "@/services/athleteRecordsService";
import { format, parseISO } from "date-fns";
import { Plus, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";

const today = () => format(new Date(), "yyyy-MM-dd");
const emptyForm = () => ({ date: today(), location: "", intensity: "5", details: "" });

const intensityTone = (value: number) =>
  value >= 7 ? "text-destructive-ink" : value >= 4 ? "text-warning-ink" : "text-success-ink";

/** How strong the pain was: a ring that fills up to 10, with the number inside */
const Intensity = ({ value }: { value: number }) => (
  <span role="img" aria-label={`${value}/10`} className="relative grid size-11 shrink-0 place-items-center">
    <svg viewBox="0 0 44 44" className={cn("absolute inset-0 -rotate-90", intensityTone(value))} fill="none" strokeWidth={4} aria-hidden>
      <circle cx={22} cy={22} r={19} className="stroke-foreground/10" />
      {value > 0 && <circle cx={22} cy={22} r={19} stroke="currentColor" strokeLinecap="round" pathLength={10} strokeDasharray={`${value} 10`} />}
    </svg>
    <span className="font-display text-[17px] font-extrabold leading-none tabular-nums" aria-hidden>{value}</span>
  </span>
);

/** Pain log of one athlete, shared by the coach and the athlete: both read and add; the athlete deletes only their own */
export const PainHistory = ({ athleteId, className }: { athleteId: string; className?: string }) => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const tr = t.admin.athletes.record;
  const isAthlete = user?.uid === athleteId;

  const [entries, setEntries] = useState<PainEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [adding, setAdding] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [toDelete, setToDelete] = useState<PainEntry | null>(null);

  useEffect(
    () =>
      subscribeToPainEntries(athleteId, setEntries, (error) => {
        console.error("Error loading pain history:", error);
        setFailed(true);
      }),
    [athleteId]
  );

  const saveError = (error: unknown) => {
    console.error("Error saving pain history:", error);
    toast({ title: t.common.error, description: tr.saveError, variant: "destructive" });
  };

  const handleAdd = async (e: React.FormEvent) => {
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
      setToDelete(null);
    } catch (error) {
      saveError(error);
      throw error; // the slider shows the failure
    }
  };

  return (
    <Card className={className}>
      <CardContent className="space-y-3 p-4 md:flex md:h-full md:flex-col">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="text-base font-semibold">{tr.painTitle}</h3>
            <p className="text-xs text-muted-foreground">{isAthlete ? tr.painSharedAthlete : tr.painSharedCoach}</p>
          </div>
          <GlassButton
            className="mr-3 w-10 shrink-0 !px-0"
            aria-label={tr.addPain}
            icon={<Plus />}
            disabled={failed}
            onClick={() => {
              setForm(emptyForm());
              setFormOpen(true);
            }}
          />
        </div>

        {failed ? (
          <p className="text-sm text-destructive">{tr.loadError}</p>
        ) : entries?.length === 0 ? (
          <p className="py-10 text-center text-sm text-muted-foreground">{tr.noPain}</p>
        ) : (
          <ul className="space-y-2 md:min-h-0 md:flex-1 md:overflow-y-auto">
            {entries?.map((entry) => (
              <li key={entry.id} className="flex items-start gap-3 rounded-2xl bg-foreground/[0.05] p-3">
                <Intensity value={entry.intensity} />
                <div className="min-w-0 flex-1 self-center">
                  <p className="text-sm font-semibold wrap-anywhere">{entry.location}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatDate(entry.date, "short", language)} · {entry.createdBy === athleteId ? (isAthlete ? tr.byYou : tr.byAthlete) : tr.byCoach}
                  </p>
                  {entry.details && <p className="mt-1 whitespace-pre-wrap text-sm text-muted-foreground wrap-anywhere">{entry.details}</p>}
                </div>
                {(!isAthlete || entry.createdBy === athleteId) && (
                  <GlassButton className="w-10 shrink-0 !px-0" aria-label={tr.deletePain} icon={<Trash2 />} onClick={() => setToDelete(entry)} />
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>

      <ResponsiveModal open={formOpen} onOpenChange={setFormOpen} title={tr.addPain} size="sm">
        <form noValidate onSubmit={handleAdd} className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="pain-location">{tr.location}</Label>
            <GlassInput id="pain-location" aria-required maxLength={100} value={form.location} placeholder={tr.locationPlaceholder} className="w-full"
              onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))} />
          </div>
          {/* Dragging these must not drag the sheet */}
          <div data-vaul-no-drag="" className="space-y-4">
            <RangeSlider color="#eab308" label={tr.intensity} min={0} max={10} step={1} startIcon="none" endIcon="none"
              value={Number(form.intensity)} onChange={(v) => setForm((f) => ({ ...f, intensity: String(Math.round(v)) }))} />
            <div className="flex justify-center">
              <GlassDateReel mode="date" intro={false} aria-label={tr.date} max={today()} value={form.date} locale={language === "pt" ? "pt-BR" : "en-GB"}
                onValueChange={(value) => value && setForm((f) => ({ ...f, date: String(value) }))} />
            </div>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="pain-details">{tr.details}</Label>
            <Textarea id="pain-details" rows={3} maxLength={500} value={form.details}
              onChange={(e) => setForm((f) => ({ ...f, details: e.target.value }))} />
          </div>
          <GlassButton type="submit" size="lg" material="tinted" className="w-full bg-primary text-primary-foreground"
            disabled={adding || !form.location.trim()}>
            {tr.addPain}
          </GlassButton>
        </form>
      </ResponsiveModal>

      <ResponsiveConfirm
        open={toDelete !== null}
        onOpenChange={(open) => !open && setToDelete(null)}
        title={tr.deletePain}
        description={tr.deleteConfirm}
        confirmLabel={t.common.delete}
        destructive
        onConfirm={handleDelete}
      />
    </Card>
  );
};

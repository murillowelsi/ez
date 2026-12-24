import { Button } from "@/components/glass/AppButton";
import { GlassTabs } from "@/components/liquid-glass";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Textarea } from "@/components/ui/textarea";
import { Spinner } from "@/components/ui/spinner";
import { motion } from "motion/react";
import { Check, MessageSquare, Share2, Trophy } from "lucide-react";
import { useState } from "react";
import { useLanguage } from "@/contexts/LanguageContext";
import { PushInvite } from "@/components/push/PushInvite";

export interface SessionSummaryData {
  workoutName: string;
  elapsed: string;
  workingSets: number;
  totalSets: number;
  volumeKg: number;
  records: { exercise: string; value: string }[];
}

interface Props {
  data: SessionSummaryData;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  t: any;
  finishing: boolean;
  onFinish: (feedback: { rpe?: number; notes: string }) => void;
  onShare: (feedback: { rpe?: number; notes: string }) => void;
}

const RPE_OPTIONS = Array.from({ length: 10 }, (_, i) => ({ value: String(i + 1), label: i + 1 }));

/** Full-screen recap after saving a strength session, with effort + note for the coach. */
const SessionSummary = ({ data, t, finishing, onFinish, onShare }: Props) => {
  const ts = t.athlete.session.summary;
  const { language } = useLanguage();
  const [rpe, setRpe] = useState<number | undefined>(undefined);
  const [notes, setNotes] = useState("");
  const [sheet, setSheet] = useState<"records" | "note" | null>(null);

  // Only numbers that say something: no "—" volume, no "0" records (those get their own list)
  const stats: { label: string; value: string; unit?: string }[] = [
    { label: ts.time, value: data.elapsed },
    { label: ts.sets, value: `${data.workingSets}/${data.totalSets}` },
    ...(data.volumeKg > 0
      ? [{ label: ts.volume, value: Math.round(data.volumeKg).toLocaleString(language === "pt" ? "pt-BR" : "en"), unit: "kg" }]
      : []),
  ];

  return (
    // Same shell as the session: the page stays put, the buttons are always at hand
    <div className="fixed inset-x-0 top-0 z-40 flex h-(--app-vh,100dvh) translate-y-(--app-vv-top,0px) flex-col bg-background">
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="mx-auto flex min-h-full max-w-lg flex-col justify-center gap-[clamp(1rem,5dvh,2.25rem)] px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-3">
          <div className="flex flex-col items-center text-center">
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 300, damping: 20 }}
              className="mb-3 flex h-16 w-16 items-center justify-center rounded-full bg-success text-background"
            >
              <Check className="h-9 w-9" strokeWidth={3} />
            </motion.span>
            <h1 className="text-2xl font-bold">{ts.title}</h1>
            <p className="text-balance text-muted-foreground">{data.workoutName}</p>
          </div>

          <div className="flex">
            {stats.map((stat) => (
              <div key={stat.label} className="min-w-0 flex-1 text-center">
                <p className="whitespace-nowrap font-display text-2xl font-extrabold tabular-nums">
                  {stat.value}
                  {stat.unit && <span className="ml-1 font-sans text-sm font-semibold text-muted-foreground">{stat.unit}</span>}
                </p>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
              </div>
            ))}
          </div>

          <div className="space-y-3">
            <p className="text-center text-lg font-semibold">{ts.rpeQuestion}</p>
            <GlassTabs
              size="lg"
              aria-label={ts.rpeQuestion}
              highlightClassName="bg-primary"
              className="!flex w-full !gap-0 [&>:not(canvas):not(svg)]:min-w-0 [&>:not(canvas):not(svg)]:flex-1 [&>:not(canvas):not(svg)]:!px-0"
              value={rpe ? String(rpe) : null}
              onValueChange={(value) => setRpe(Number(value))}
              options={RPE_OPTIONS}
            />
            <div className="flex justify-between px-2 text-sm text-muted-foreground">
              <span>{ts.rpeEasy}</span>
              <span>{ts.rpeMax}</span>
            </div>
          </div>

          {/* The rest is one tap away */}
          <div className="flex flex-wrap justify-center gap-2">
            {data.records.length > 0 && (
              <Button variant="outline" className="rounded-full" onClick={() => setSheet("records")}>
                <Trophy className="text-primary-ink" />
                {ts.records} · {data.records.length}
              </Button>
            )}
            <Button variant="outline" className="rounded-full" onClick={() => setSheet("note")}>
              {notes.trim() ? <Check className="text-success-ink" /> : <MessageSquare />}
              {ts.notesLabel}
            </Button>
          </div>

          {/* Once, after the first finished workout: ask about notifications (tap only) */}
          <PushInvite
            compact
            place="first-workout"
            title={t.push.invite.firstWorkoutTitle}
            description={t.push.invite.firstWorkoutDescription}
          />
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-lg shrink-0 gap-3 px-4 pt-2 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <Button variant="outline" className="!h-14 flex-1 rounded-full !text-base font-bold" onClick={() => onFinish({ rpe, notes })} disabled={finishing}>
          {finishing && <Spinner size="xs" />}
          {ts.finish}
        </Button>
        <Button className="!h-14 flex-1 rounded-full !text-base font-bold" onClick={() => onShare({ rpe, notes })} disabled={finishing}>
          <Share2 />
          {ts.share}
        </Button>
      </div>

      <ResponsiveModal open={sheet === "records"} onOpenChange={() => setSheet(null)} title={ts.newRecords}>
        <div className="space-y-3 pb-2">
          {data.records.map((record) => (
            <div key={record.exercise} className="flex items-center justify-between gap-3">
              <span className="truncate">{record.exercise}</span>
              <span className="shrink-0 font-bold tabular-nums">{record.value}</span>
            </div>
          ))}
        </div>
      </ResponsiveModal>
      <ResponsiveModal
        open={sheet === "note"}
        onOpenChange={() => setSheet(null)}
        title={ts.notesLabel}
        footer={
          <Button className="!h-12 w-full rounded-full !text-base font-bold" onClick={() => setSheet(null)}>
            {ts.noteDone}
          </Button>
        }
      >
        <Textarea
          aria-label={ts.notesLabel}
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          placeholder={ts.notesPlaceholder}
          rows={4}
          className="resize-none px-4 py-3 focus-visible:ring-inset focus-visible:ring-offset-0"
        />
      </ResponsiveModal>
    </div>
  );
};

export default SessionSummary;

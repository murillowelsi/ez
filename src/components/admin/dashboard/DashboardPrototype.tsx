import { fill } from "@/lib/plural";
/**
 * Coach home: Apple-like layout (large title, grouped lists, rings) that uses the
 * whole width: header and search on one line, the week beside the notices, and two
 * lists that take the remaining height.
 */
import { GlassButton } from "@/components/liquid-glass";
import { Check, ChevronRight, MessageCircle, CalendarPlus, MessageSquareQuote, Send, Users } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import { format } from "date-fns";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { SportIcon, RaceIcon } from "@/components/icons/sport-icons";
import { sportKey } from "@/components/timeline/sport";
import type { AttentionItem, AttentionReason } from "./AttentionList";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { GlassCounter } from "@/components/liquid-glass";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { GlassSearch } from "@/components/liquid-glass/glass-search";
import { useState } from "react";
import type { User } from "@/types/user";
import { formatDate } from "@/lib/dates";
import { GlassSurface } from "@/components/glass/GlassSurface";
import { cn } from "@/lib/utils";
import { ChatService } from "@/services/chat";
import type { RaceNotice, WeekStats, WorkoutGroup } from "@/utils/coachDashboard";

const SYSTEM_FONT = '-apple-system, BlinkMacSystemFont, "SF Pro Text", Inter, sans-serif';
// Separator starts after the leading icon/avatar, as in iOS grouped lists
const ROW = "relative flex min-h-[60px] items-center gap-3 px-4 py-2.5 not-last:after:absolute not-last:after:bottom-0 not-last:after:left-[68px] not-last:after:right-0 not-last:after:h-px not-last:after:bg-border/60";

interface Props {
  greeting: string;
  athletes: User[];
  actions: React.ReactNode;
  attention: AttentionItem[];
  today: WorkoutGroup[];
  week: WeekStats;
  races: RaceNotice[];
  pendingTestimonials: number;
  athleteName: (id: string) => string;
  onAssign: (athleteId: string) => void;
}

/** Quick reply without leaving the home; the popover grows out of its own button */
function Reply({ athlete }: { athlete: User }) {
  const { t } = useLanguage();
  const tv = t.admin.dashboard.v2;
  const { user, displayName } = useAuth();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "error">("idle");

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !text.trim()) return;
    setStatus("sending");
    try {
      const chat = await ChatService.createOrGetChat(athlete.id, athlete.displayName, user.uid);
      await ChatService.sendMessage(chat.id, user.uid, text.trim(), displayName || user.email || "Coach");
      setText("");
      setStatus("idle");
      setOpen(false);
    } catch {
      setStatus("error");
    }
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <GlassButton className="w-10 !px-0" aria-label={`${tv.reply}: ${athlete.displayName}`} icon={<MessageCircle />} />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 rounded-2xl">
        <p className="text-sm font-semibold">{athlete.displayName}</p>
        <form onSubmit={send} className="mt-3 flex items-center gap-2">
          <Input value={text} onChange={(e) => setText(e.target.value)} className="h-11 min-w-0 flex-1 rounded-full px-4"
            placeholder={tv.replyPlaceholder.replace("{{name}}", athlete.displayName.split(" ")[0])}
            aria-label={tv.replyPlaceholder.replace("{{name}}", athlete.displayName)} />
          <Button type="submit" size="icon" className="h-11 w-11 shrink-0 rounded-full" aria-label={tv.send} disabled={!text.trim() || status === "sending"}>
            <Send />
          </Button>
        </form>
        {status === "error" && <p role="alert" className="mt-2 text-xs text-destructive-ink">{tv.sendError}</p>}
      </PopoverContent>
    </Popover>
  );
}

function Ring({ value, size, stroke, done }: { value: number; size: number; stroke: number; done?: boolean }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} className="-rotate-90" aria-hidden>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} className="stroke-foreground/15" />
      {value > 0 && (
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={stroke} strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - value)} className={done ? "stroke-success-ink" : "stroke-primary"} />
      )}
    </svg>
  );
}

/** A titled panel that takes the height left on screen and scrolls inside */
const Section = ({ title, badge, children }: { title: string; badge?: React.ReactNode; children: React.ReactNode }) => (
  <GlassSurface role="region" aria-label={title} className="flex flex-col md:min-h-0">
    <h2 className="flex shrink-0 items-center gap-3 px-4 pb-1 pt-3.5 text-lg font-bold tracking-tight" style={{ fontFamily: SYSTEM_FONT }}>{title}{badge}</h2>
    <div className="rounded-b-[inherit] md:min-h-0 md:flex-1 md:overflow-y-auto">{children}</div>
  </GlassSurface>
);

export function DashboardPrototype({ greeting, athletes, actions, attention, today, week, races, pendingTestimonials, athleteName, onAssign }: Props) {
  const { t, language } = useLanguage();
  const tv = t.admin.dashboard.v2;
  const ta = t.admin.dashboard.attention;
  const navigate = useNavigate();
  const hasNotices = races.length > 0 || pendingTestimonials > 0;
  // Progress counts only what was due by today: the rest of the week isn't late yet
  const soFar = week.days.filter((d) => !d.isFuture);
  const due = soFar.reduce((n, d) => n + d.planned, 0);
  const doneByNow = soFar.reduce((n, d) => n + d.done, 0);
  const pct = due ? Math.round((doneByNow / due) * 100) : 0;

  const reasonText = (r: AttentionReason) => {
    switch (r.kind) {
      case "overdue": return { text: fill(ta.overdue, { n: r.count }), tone: "text-destructive-ink" };
      case "skipped": return { text: fill(ta.skipped, { n: r.count }), tone: "text-destructive-ink" };
      case "highEffort": return { text: ta.highEffort.replace("{{n}}", String(r.rpe)), tone: "text-sport-strength" };
      case "note": return { text: `“${r.text}”`, tone: "text-muted-foreground" };
      case "noPlan": return { text: ta.noPlan, tone: "text-warning-ink" };
    }
  };

  return (
    <div className="mx-auto max-w-[1600px] space-y-4 p-4 pb-28 antialiased md:flex md:h-full md:flex-col md:p-5 md:[&>*]:shrink-0" style={{ fontFamily: SYSTEM_FONT }}>
      {/* Phones: the greeting on one line, then search and actions side by side */}
      <header className="flex flex-wrap items-center gap-x-2 gap-y-3 px-1 md:items-end md:gap-3">
        <div className="mr-auto min-w-0 basis-full md:basis-auto">
          <p className="text-xs font-semibold text-muted-foreground first-letter:uppercase">{formatDate(new Date(), "weekdayLong", language)}</p>
          <h1 className="truncate text-[clamp(1.375rem,7vw,2.125rem)] font-bold leading-tight tracking-tight" style={{ fontFamily: SYSTEM_FONT }}>{greeting}</h1>
        </div>
        <GlassSearch
          className="!w-auto min-w-0 flex-1 md:!w-72 md:flex-none"
          // Lighter than the kit's near-black, to sit with the panels around it
          optics={{ dark: { tintColor: "#48484c", tint: 0.45 } }}
          tint={0.45}
          label={t.admin.users.searchPlaceholder}
          placeholder={t.admin.users.searchPlaceholder}
          layers={[{
            value: "athletes",
            label: t.admin.athletes.tabAthletes,
            icon: <Users />,
            items: athletes.map((a) => ({ value: a.id, label: a.displayName })),
          }]}
          onAction={(item) => navigate(`/admin/athletes/${item.value}`)}
        />
        {actions}
      </header>

      {/* Week: one big ring, seven small ones */}
      <div className={cn("grid gap-4", hasNotices && "lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]")}>
      <GlassSurface className="flex flex-col gap-5 p-5 sm:flex-row sm:items-center md:py-3">
        <div className="flex items-center gap-4">
          <div className="relative grid place-items-center">
            <Ring value={pct / 100} size={92} stroke={11} done={due > 0 && doneByNow === due} />
            <span className="absolute flex text-xl font-bold tabular-nums"><GlassCounter value={pct} />%</span>
          </div>
          <div>
            <p className="text-sm font-semibold text-muted-foreground">{tv.thisWeek}</p>
            <p className="text-3xl font-bold tabular-nums tracking-tight">
              {doneByNow}<span className="text-muted-foreground">/{due}</span>
            </p>
            <p className="text-xs text-muted-foreground">{tv.weekTotal.replace("{{n}}", String(week.planned))}</p>
          </div>
        </div>
        <ol className="grid flex-1 grid-cols-7 sm:pl-4">
          {week.days.map((d) => (
            <li key={d.date.toISOString()}>
              <Link to={`/admin/calendar?date=${format(d.date, "yyyy-MM-dd")}`} className="flex flex-col items-center gap-1.5 py-1">
                <span className={cn("grid h-6 min-w-6 place-items-center rounded-full px-1 text-[11px] font-semibold",
                  d.isToday ? "bg-primary text-primary-foreground" : "text-muted-foreground")}>
                  {formatDate(d.date, "dayNameShort", language).replace(".", "")}
                </span>
                <Ring value={d.planned ? d.done / d.planned : 0} size={30} stroke={4} done={d.planned > 0 && d.done === d.planned} />
                <span className="text-[11px] tabular-nums text-muted-foreground">{d.planned ? `${d.done}/${d.planned}` : "–"}</span>
              </Link>
            </li>
          ))}
        </ol>
      </GlassSurface>

      {hasNotices && (
        <GlassSurface>
        <ul className="flex h-full max-h-44 flex-col justify-center overflow-y-auto rounded-[inherit]">
          {races.map((r) => (
            <li key={r.eventId} className={ROW}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-sport-strength/15 text-sport-strength"><RaceIcon className="h-5 w-5" /></span>
              <Link to={`/admin/athletes/${r.athleteId}?tab=events`} className="min-w-0 flex-1 text-[15px] after:absolute after:inset-0">
                {(r.days === 0 ? tv.raceToday : tv.raceNotice).replace("{{name}}", athleteName(r.athleteId)).replace("{{race}}", r.title).replace("{{n}}", String(r.days))}
              </Link>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
            </li>
          ))}
          {pendingTestimonials > 0 && (
            <li className={ROW}>
              <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary-ink"><MessageSquareQuote className="h-5 w-5" /></span>
              <Link to="/admin/testimonials" className="min-w-0 flex-1 text-[15px] after:absolute after:inset-0">
                {fill(tv.testimonialNotice, { n: pendingTestimonials })}
              </Link>
              <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground/60" />
            </li>
          )}
        </ul>
        </GlassSurface>
      )}
      </div>

      <div className="grid gap-4 md:min-h-52 md:flex-1 md:grid-cols-2 md:grid-rows-[minmax(0,1fr)]">
        <Section title={t.admin.dashboard.needsAttention} badge={attention.length ? <span className="rounded-full bg-destructive/15 px-2.5 py-0.5 text-sm tabular-nums text-destructive-ink">{attention.length}</span> : null}>
          {attention.length === 0 ? (
            <p className="px-4 py-3 text-[15px] text-success-ink">{tv.allGood}</p>
          ) : (
            <ul>
              {attention.map((item) => {
                const onlyNoPlan = item.reasons.every((r) => r.kind === "noPlan");
                return (
                  <li key={item.athlete.id} className={ROW}>
                    <CachedAvatar src={item.athlete.photoURL} alt="" fallback={item.athlete.displayName.charAt(0).toUpperCase()} className="h-10 w-10 shrink-0" />
                    <Link to={`/admin/athletes/${item.athlete.id}`} className="min-w-0 flex-1 after:absolute after:inset-0">
                      <span className="block truncate text-[17px] font-semibold tracking-tight">{item.athlete.displayName}</span>
                      <span className="line-clamp-2 text-[13px] leading-snug">
                        {item.reasons.map((r, i) => {
                          const { text, tone } = reasonText(r);
                          return (
                            <span key={r.kind}>
                              {i > 0 && <span className="text-muted-foreground"> · </span>}
                              <span className={tone}>{text}</span>
                            </span>
                          );
                        })}
                      </span>
                    </Link>
                    <span className="relative z-10 shrink-0">
                    {onlyNoPlan ? (
                      <GlassButton className="w-10 !px-0" aria-label={ta.plan} onClick={() => onAssign(item.athlete.id)} icon={<CalendarPlus />} />
                    ) : (
                      <Reply athlete={item.athlete} />
                    )}
                    </span>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>

        <Section title={tv.today}>
          {today.length === 0 ? (
            <p className="px-4 py-3 text-[15px] text-muted-foreground">{tv.noWorkoutToday}</p>
          ) : (
            <ul>
              {today.map((g) => {
                const sport = sportKey(g.type);
                const all = [...g.missing, ...g.done];
                return (
                  <li key={g.workoutId} className={cn(ROW, "items-start py-3")}>
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl" style={{ background: `hsl(var(--sport-${sport}) / 0.15)` }}>
                      <SportIcon type={g.type} className="h-5 w-5" style={{ color: `hsl(var(--sport-${sport}))` }} aria-hidden />
                    </span>
                    <div className="min-w-0 flex-1 space-y-2">
                      <p className="flex items-baseline gap-3">
                        <span className="min-w-0 flex-1 truncate text-[17px] font-semibold tracking-tight">{g.name}</span>
                        <span className="text-sm tabular-nums text-muted-foreground">{g.done.length}/{all.length}</span>
                      </p>
                      <ul className="flex flex-wrap gap-1.5">
                        {all.map((a) => (
                          <li key={a.id}>
                            <Link to={`/admin/athletes/${a.athleteId}`}
                              className={cn("flex h-8 items-center gap-1.5 rounded-full px-3 text-[13px] font-medium transition-colors",
                                a.completedAt ? "bg-success-ink/15 text-success-ink" : "bg-foreground/[0.07] text-muted-foreground hover:text-foreground")}>
                              {a.completedAt && <Check className="h-3.5 w-3.5" aria-label={tv.didIt} />}
                              {a.athlete.displayName}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Section>
      </div>
    </div>
  );
}

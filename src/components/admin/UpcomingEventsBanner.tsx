import { RaceIcon } from "@/components/icons/sport-icons";
import { useEffect, useState } from "react";
import { differenceInCalendarDays, differenceInWeeks } from "date-fns";
import { Sparkles, Target, Trophy, ChevronRight } from "lucide-react";
import { getAllEvents } from "@/services/athleteEventsService";
import { getUserById } from "@/services/usersService";
import { useLanguage } from "@/contexts/LanguageContext";
import type { AthleteEvent, AthleteEventType } from "@/types/athleteEvent";
import { Card } from "@/components/ui/card";
import { GlassPopover, GlassPopoverContent, GlassPopoverTrigger } from "@/components/liquid-glass/glass-popover";
import { cn } from "@/lib/utils";
import { formatDate } from "@/lib/dates";

const typeIcon: Record<AthleteEventType, React.ElementType> = {
  race: RaceIcon,
  test: Target,
  milestone: Trophy,
  other: Sparkles,
};

interface EventWithAthlete extends AthleteEvent {
  athleteName: string;
}

const UpcomingEventsBanner = ({ athleteIdFilter, compact = false }: { athleteIdFilter?: string; compact?: boolean }) => {
  const { t, language } = useLanguage();
  const [events, setEvents] = useState<EventWithAthlete[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const all = await getAllEvents();
        const upcoming = all.filter((e) => differenceInCalendarDays(e.eventDate, new Date()) >= 0);
        const enriched = await Promise.all(
          upcoming.map(async (e) => {
            const athlete = await getUserById(e.athleteId);
            return athlete && !athlete.disabled ? { ...e, athleteName: athlete.displayName || "Athlete" } : null;
          })
        );
        if (!cancelled) setEvents(enriched.filter((e) => e !== null).slice(0, 12));
      } catch (err) {
        console.warn("Failed to load events for admin banner:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const filtered = athleteIdFilter && athleteIdFilter !== "all"
    ? events.filter((e) => e.athleteId === athleteIdFilter)
    : events;

  if (loading || filtered.length === 0) return null;

  const countdownFor = (date: Date) => {
    const days = differenceInCalendarDays(date, new Date());
    const cd = t.athlete.events.countdown;
    if (days === 0) return cd.today;
    if (days === 1) return cd.tomorrow;
    return days < 14
      ? cd.daysShort.replace("{{count}}", String(days))
      : cd.weeksShort.replace("{{count}}", String(differenceInWeeks(date, new Date())));
  };

  // Desktop: one button in the calendar header, so the month gets the whole height
  if (compact) {
    return (
      <GlassPopover>
        <GlassPopoverTrigger data-glass-fill="" className="!h-11 dark:!bg-[#343436]" aria-label={`${t.admin.calendar.upcomingAthleteEvents} (${filtered.length})`}>
          <RaceIcon className="text-primary md:hidden @2xl:md:block" />
          <span className="tabular-nums">{filtered.length}</span> <span className="md:hidden @5xl:md:inline">{t.admin.calendar.eventsShort}</span>
        </GlassPopoverTrigger>
        <GlassPopoverContent over="edge" align="start" className="w-80">
          <p className="font-semibold">{t.admin.calendar.upcomingAthleteEvents}</p>
          <ul className="mt-3 max-h-80 space-y-3 overflow-y-auto">
            {filtered.map((e) => (
              <li key={e.id} className="flex items-center gap-3">
                <span className="w-11 shrink-0 text-center leading-none">
                  <span className="block text-[10px] font-bold uppercase text-muted-foreground">{formatDate(e.eventDate, "month", language)}</span>
                  <span className="text-xl font-bold">{e.eventDate.getDate()}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{e.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{e.athleteName} · {countdownFor(e.eventDate)}</span>
                </span>
              </li>
            ))}
          </ul>
        </GlassPopoverContent>
      </GlassPopover>
    );
  }


  return (
    <div className="px-4 pt-3 pb-2">
      <div className="flex items-center gap-2 mb-2">
        <RaceIcon className="h-4 w-4 text-primary" />
        <h3 className="font-display font-bold text-sm">{t.admin.calendar.upcomingAthleteEvents}</h3>
        <span className="text-xs text-muted-foreground">({filtered.length})</span>
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1 scrollbar-hide">
        {filtered.map((e) => {
          const days = differenceInCalendarDays(e.eventDate, new Date());
          const Icon = typeIcon[e.type];
          const countdown = countdownFor(e.eventDate);
          const isClose = days <= 7;

          return (
            <Card
              key={e.id}
              className={cn(
                "shrink-0 min-w-[240px] p-3 border-border/50 transition-all",
                isClose && "border-primary/40 shadow-md ring-1 ring-primary/20"
              )}
            >
              <div className="flex items-start gap-2">
                <div
                  className={cn(
                    "flex flex-col items-center justify-center rounded-lg px-2 py-1 shrink-0",
                    isClose
                      ? "bg-linear-to-br from-primary to-primary/80 text-primary-foreground"
                      : "bg-muted text-muted-foreground"
                  )}
                  style={{ minWidth: 44 }}
                >
                  <span className="text-[9px] font-bold tracking-widest">
                    {formatDate(e.eventDate, "month", language).toUpperCase()}
                  </span>
                  <span className="font-display text-xl font-extrabold leading-none">
                    {e.eventDate.getDate()}
                  </span>
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-sm truncate flex items-center gap-1">
                    <Icon className="h-3 w-3 shrink-0 text-muted-foreground" />
                    {e.title}
                  </p>
                  <p className="text-xs text-muted-foreground truncate">{e.athleteName}</p>
                  <p className={cn(
                    "text-xs font-bold mt-1",
                    isClose ? "text-primary" : "text-muted-foreground"
                  )}>
                    {countdown}
                  </p>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};

export default UpcomingEventsBanner;

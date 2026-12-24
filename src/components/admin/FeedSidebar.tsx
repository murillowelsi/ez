import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { differenceInCalendarDays, isSameWeek, isToday } from "date-fns";
import { Check, ChevronRight } from "lucide-react";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { GlassSurface } from "@/components/glass/GlassSurface";
import { GlassButton } from "@/components/liquid-glass";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDate } from "@/lib/dates";
import { getAllEvents } from "@/services/athleteEventsService";
import { getUsersByRole } from "@/services/usersService";
import { getAllAssignmentsWithDetails } from "@/services/workoutAssignmentsService";
import type { AthleteEvent } from "@/types/athleteEvent";
import type { User } from "@/types/user";

type Assignment = Awaited<ReturnType<typeof getAllAssignmentsWithDetails>>[number];

const Panel = ({ title, onOpen, children }: { title: string; onOpen?: () => void; children: React.ReactNode }) => (
  <GlassSurface role="region" aria-label={title} className="p-4">
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="font-semibold">{title}</h2>
      {onOpen && (
        <GlassButton size="sm" className="w-8 !px-0" onClick={onOpen} aria-label={title} icon={<ChevronRight />} />
      )}
    </div>
    {children}
  </GlassSurface>
);

/** What the coach wants next to the feed: today, the week per athlete and what's coming */
export function FeedSidebar() {
  const { t, language } = useLanguage();
  const navigate = useNavigate();
  const labels = t.timeline.coach.sidebar;
  const [athletes, setAthletes] = useState<User[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [events, setEvents] = useState<AthleteEvent[]>([]);

  useEffect(() => {
    let cancelled = false;
    Promise.all([getUsersByRole("athlete"), getAllAssignmentsWithDetails(), getAllEvents()])
      .then(([users, all, allEvents]) => {
        if (cancelled) return;
        setAthletes(users);
        setAssignments(all);
        setEvents(allEvents.filter((e) => users.some((u) => u.id === e.athleteId) && differenceInCalendarDays(e.eventDate, new Date()) >= 0).slice(0, 4));
      })
      // The feed works without the side panel
      .catch((error) => console.warn("Failed to load the feed sidebar:", error));
    return () => {
      cancelled = true;
    };
  }, []);

  const nameOf = (id: string) => athletes.find((a) => a.id === id)?.displayName ?? "—";
  const today = assignments.filter((a) => isToday(a.scheduledDate));
  const week = assignments.filter((a) => isSameWeek(a.scheduledDate, new Date(), { weekStartsOn: 1 }));

  return (
    <div className="space-y-4">
      <Panel title={labels.today} onOpen={() => navigate("/admin/calendar")}>
        {today.length === 0 ? (
          <p className="text-sm text-muted-foreground">{labels.nothingToday}</p>
        ) : (
          <ul className="space-y-2">
            {today.map((a) => (
              <li key={a.id} className="flex items-center gap-2 text-sm">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{nameOf(a.athleteId)}</span>
                  <span className="block truncate text-xs text-muted-foreground">{a.workout.name}</span>
                </span>
                {a.completedAt && <Check className="h-4 w-4 shrink-0 text-success-ink" aria-label={t.admin.calendar.done} />}
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel title={labels.week} onOpen={() => navigate("/admin/users")}>
        <ul className="space-y-3">
          {athletes.map((athlete) => {
            const own = week.filter((a) => a.athleteId === athlete.id);
            const done = own.filter((a) => a.completedAt).length;
            return (
              <li key={athlete.id}>
                <button
                  type="button"
                  onClick={() => navigate(`/admin/athletes/${athlete.id}`)}
                  className="flex w-full items-center gap-3 text-left"
                >
                  <CachedAvatar src={athlete.photoURL} alt="" fallback={athlete.displayName.charAt(0).toUpperCase()} className="h-8 w-8" />
                  <span className="min-w-0 flex-1">
                    <span className="flex justify-between gap-2 text-sm">
                      <span className="truncate font-medium">{athlete.displayName}</span>
                      <span className="shrink-0 tabular-nums text-muted-foreground">{own.length ? `${done}/${own.length}` : "–"}</span>
                    </span>
                    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-foreground/10">
                      <span className="block h-full rounded-full bg-primary" style={{ width: `${own.length ? (done / own.length) * 100 : 0}%` }} />
                    </span>
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </Panel>

      {events.length > 0 && (
        <Panel title={labels.upcoming}>
          <ul className="space-y-3">
            {events.map((e) => (
              <li key={e.id} className="flex items-center gap-3">
                <span className="w-10 shrink-0 text-center leading-none">
                  <span className="block text-[10px] font-bold uppercase text-muted-foreground">{formatDate(e.eventDate, "month", language)}</span>
                  <span className="text-lg font-bold">{e.eventDate.getDate()}</span>
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{e.title}</span>
                  <span className="block truncate text-xs text-muted-foreground">{nameOf(e.athleteId)}</span>
                </span>
              </li>
            ))}
          </ul>
        </Panel>
      )}
    </div>
  );
}

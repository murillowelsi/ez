import { BackButton } from "@/components/BackButton";
import AdminLayout from "@/components/AdminLayout";
import AthleteRecord from "@/components/admin/AthleteRecord";
import { ZonesPanel } from "@/components/athlete/ZonesPanel";
import ActivityCard from "@/components/athlete/ActivityCard";
import { ProgressSummaryChart } from "@/components/athlete/ProgressSummaryChart";
import { TrainingLogCalendar } from "@/components/athlete/TrainingLogCalendar";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { Card, CardContent } from "@/components/ui/card";
import { GlassButton, GlassTabs } from "@/components/liquid-glass";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { useLanguage } from "@/contexts/LanguageContext";
import { subscribeToAssignmentsByAthlete } from "@/services/workoutAssignmentsService";
import { subscribeToEventsByAthlete } from "@/services/athleteEventsService";
import { getUserById } from "@/services/usersService";
import { type WorkoutType } from "@/types/workout";
import { modalityAccent } from "@/utils/modalityColors";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import type { AthleteEvent } from "@/types/athleteEvent";
import type { User } from "@/types/user";
import {
  actualDurationSec,
  estimateWorkoutDurationSec,
  formatHours,
} from "@/utils/workoutDuration";
import { differenceInCalendarDays, isThisWeek } from "date-fns";
import { ChevronRight, Dumbbell, Plus } from "lucide-react";
import { CalendarAssignDialog } from "@/components/workout/CalendarAssignDialog";
import { GrBike, GrRun, GrSwim } from "react-icons/gr";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { useIsMobile } from "@/hooks/use-mobile";
import { formatDate } from "@/lib/dates";
import { cn } from "@/lib/utils";
import { Link, useNavigate, useParams } from "react-router-dom";
import EventCard from "@/components/athlete/EventCard";
import { DetailSkeleton } from "@/components/feedback/skeletons";

const modalityIcons = {
  running: GrRun,
  cycling: GrBike,
  swimming: GrSwim,
  strength: Dumbbell,
} as const;


const AdminAthleteHistory = () => {
  const { athleteId } = useParams<{ athleteId: string }>();
  const navigate = useNavigate();
  const { t, language } = useLanguage();
  const isMobile = useIsMobile();
  const tp = t.athlete.profile;
  const te = t.athlete.events;
  const ta = t.admin.athletes;

  const [athlete, setAthlete] = useState<User | null>(null);
  const [assignments, setAssignments] = useState<AssignmentWithWorkout[]>([]);
  const [events, setEvents] = useState<AthleteEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [assignOpen, setAssignOpen] = useState(false);
  const [tab, setTab] = useState("progress");

  useEffect(() => {
    if (!athleteId) return;
    getUserById(athleteId).then((u) => setAthlete(u));
    const unsubA = subscribeToAssignmentsByAthlete(athleteId, (data) => {
      setAssignments(data);
      setLoading(false);
    });
    const unsubE = subscribeToEventsByAthlete(athleteId, setEvents);
    return () => {
      unsubA();
      unsubE();
    };
  }, [athleteId]);

  const completed = useMemo(
    () =>
      assignments
        .filter((a) => a.completedAt)
        .sort((a, b) => b.completedAt!.getTime() - a.completedAt!.getTime()),
    [assignments]
  );

  const upcomingEvents = useMemo(
    () => events.filter((e) => differenceInCalendarDays(e.eventDate, new Date()) >= 0),
    [events]
  );

  const weekStats = useMemo(() => {
    // Extra sessions logged by the athlete aren't part of the plan, so they don't count towards compliance
    const week = assignments.filter((a) => !a.selfLogged && isThisWeek(a.scheduledDate, { weekStartsOn: 1 }));
    return { planned: week.length, done: week.filter((a) => a.completedAt).length };
  }, [assignments]);

  const compliance = weekStats.planned > 0 ? Math.round((weekStats.done / weekStats.planned) * 100) : 0;

  const modalityStats = useMemo(() => {
    const types: WorkoutType[] = ["running", "cycling", "swimming", "strength"];
    const weekly = assignments.filter((a) => isThisWeek(a.scheduledDate, { weekStartsOn: 1 }));
    return types.map((type) => {
      const items = weekly.filter((a) => a.workout.type === type);
      const planned = items.filter((a) => !a.selfLogged).reduce((acc, a) => acc + estimateWorkoutDurationSec(a.workout), 0);
      const completedSec = items
        .filter((a) => a.completedAt)
        .reduce((acc, a) => acc + (actualDurationSec(a) || estimateWorkoutDurationSec(a.workout)), 0);
      return { type, planned, completed: completedSec };
    });
  }, [assignments]);

  if (loading || !athlete) {
    return (
      <AdminLayout>
        <DetailSkeleton className="p-4 md:p-6" />
      </AdminLayout>
    );
  }

  const tabs = (
    <GlassTabs
      aria-label={athlete.displayName}
      size={isMobile ? "sm" : "md"}
      value={tab}
      onValueChange={setTab}
      options={[
        { value: "progress", label: tp.tabs.progress },
        { value: "activities", label: tp.tabs.activities },
        { value: "events", label: tp.tabs.events },
        // Five tabs do not fit a phone: there the zones are part of the record
        ...(isMobile ? [] : [{ value: "zones", label: t.zones.title }]),
        { value: "record", label: ta.record.tab },
      ]}
      className={cn(isMobile && "!flex w-full [&>:not(canvas):not(svg)]:flex-1")}
    />
  );
  const activeSports = modalityStats.filter((m) => m.planned > 0 || m.completed > 0);
  const empty = (text: string) => (
    <div className="rounded-2xl border border-dashed border-border/60 bg-muted/20 px-4 py-12 text-center">
      <p className="text-sm text-muted-foreground">{text}</p>
    </div>
  );

  const week = (
    <Card className="border-border/50">
      <CardContent className="space-y-4 p-4">
        <div className="flex items-center gap-4">
          <ComplianceRing value={compliance} label={`${tp.stats.compliance}: ${compliance}%`} />
          <div className="min-w-0">
            <h3 className="text-sm text-muted-foreground first-letter:uppercase">{tp.stats.thisWeek}</h3>
            <p className="font-display text-2xl font-extrabold leading-tight tabular-nums">
              {weekStats.done}
              <span className="text-muted-foreground">/{weekStats.planned}</span>
            </p>
            <p className="text-xs text-muted-foreground">{tp.workoutsCompleted}</p>
          </div>
        </div>
        {activeSports.length === 0 ? (
          <p className="text-sm italic text-muted-foreground">{tp.noModalityActivity}</p>
        ) : (
          <div className="space-y-2.5">
            {activeSports.map((m) => {
              const Icon = modalityIcons[m.type];
              const accent = modalityAccent(m.type);
              const pct = m.planned > 0 ? Math.min(100, Math.round((m.completed / m.planned) * 100)) : 100;
              return (
                <div key={m.type}>
                  <div className="flex items-center gap-2 text-sm">
                    <Icon className="h-4 w-4 shrink-0" style={{ color: accent }} aria-hidden />
                    <span className="truncate font-medium">{tp.modalities[m.type]}</span>
                    <span className="ml-auto shrink-0 text-xs tabular-nums">
                      <span className="font-semibold">{formatHours(m.completed)}</span>
                      <span className="text-muted-foreground"> / {formatHours(m.planned)}</span>
                    </span>
                  </div>
                  <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-foreground/10">
                    <div className="h-full rounded-full transition-all" style={{ width: `${pct}%`, background: accent }} />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );

  return (
    <AdminLayout fullHeight={!isMobile}>
      <Tabs value={tab} onValueChange={setTab} className="flex w-full flex-col gap-4 p-4 md:h-full md:min-h-0 md:gap-3">
        <div className="flex shrink-0 items-center gap-3">
          <BackButton onClick={() => navigate("/admin/users")} label={ta.backToList} />
          <CachedAvatar
            src={athlete.photoURL}
            alt=""
            fallback={athlete.displayName.charAt(0).toUpperCase()}
            className="h-11 w-11 shrink-0"
            fallbackClassName="bg-primary text-primary-foreground text-lg font-bold"
          />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-lg font-bold leading-tight">{athlete.displayName}</h1>
            <p className="truncate text-xs text-muted-foreground">{athlete.email}</p>
          </div>
          {!isMobile && tabs}
          <GlassButton
            material="tinted"
            onClick={() => setAssignOpen(true)}
            aria-label={t.admin.assign.title}
            title={t.admin.assign.title}
            className="!h-11 w-11 bg-primary !px-0 text-primary-foreground xl:w-auto xl:!px-5"
          >
            <Plus />
            <span className="hidden xl:inline">{t.admin.assign.title}</span>
          </GlassButton>
        </div>
        {isMobile && tabs}

        {isMobile ? (
          <TabsContent value="progress" className="mt-0 space-y-4">
            {week}
            <ProgressSummaryChart assignments={assignments} />
            <TrainingLogCalendar assignments={assignments} />
          </TabsContent>
        ) : (
          // One screen: the week and the month on the left, the trend and what is next on the right
          <TabsContent
            value="progress"
            className="mt-0 min-h-0 flex-1 grid-cols-[minmax(16rem,20rem)_minmax(0,1fr)] gap-3 overflow-y-auto data-[state=active]:grid"
          >
            <div className="flex min-h-0 flex-col gap-3">
              <div className="shrink-0">{week}</div>
              <div className="min-h-[15rem] flex-1">
                <TrainingLogCalendar assignments={assignments} mini />
              </div>
            </div>
            <div className="flex min-h-0 flex-col gap-3">
              <div className="min-h-[15rem] flex-[3]">
                <ProgressSummaryChart assignments={assignments} fill />
              </div>
              <div className="grid min-h-[11rem] flex-[2] grid-cols-2 gap-3">
                <Panel title={tp.tabs.activities} count={completed.length} onOpen={() => setTab("activities")}>
                  {completed.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{tp.noActivities}</p>
                  ) : (
                    completed.slice(0, 10).map((a) => {
                      const Icon = modalityIcons[a.workout.type];
                      return (
                        <Link
                          key={a.id}
                          to={`/admin/athletes/${athlete.id}/activity/${a.id}`}
                          className="flex items-center gap-2.5 rounded-xl px-2 py-1.5 transition-colors hover:bg-foreground/[0.06]"
                        >
                          <Icon className="h-4 w-4 shrink-0" style={{ color: modalityAccent(a.workout.type) }} aria-hidden />
                          <span className="min-w-0 flex-1 truncate text-sm font-medium">{a.workout.name}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">{formatDate(a.completedAt!, "short", language)}</span>
                        </Link>
                      );
                    })
                  )}
                </Panel>
                <Panel title={tp.tabs.events} count={upcomingEvents.length} onOpen={() => setTab("events")}>
                  {upcomingEvents.length === 0 ? (
                    <p className="text-sm text-muted-foreground">{te.noEvents}</p>
                  ) : (
                    upcomingEvents.map((e) => (
                      <div key={e.id} className="flex items-center gap-3 px-2 py-1.5">
                        <span className="w-9 shrink-0 text-center">
                          <span className="block text-[10px] font-bold uppercase text-muted-foreground">{formatDate(e.eventDate, "month", language)}</span>
                          <span className="block font-display text-lg font-extrabold leading-none">{e.eventDate.getDate()}</span>
                        </span>
                        <span className="min-w-0 flex-1 truncate text-sm font-medium">{e.title}</span>
                      </div>
                    ))
                  )}
                </Panel>
              </div>
            </div>
          </TabsContent>
        )}

        <TabsContent value="activities" className="mt-0 min-h-0 md:flex-1 md:overflow-y-auto">
          {completed.length === 0 ? empty(tp.noActivities) : (
            <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
              {completed.map((a) => (
                <ActivityCard
                  key={a.id}
                  assignment={a}
                  athleteName={athlete.displayName}
                  variant="compact"
                  allAssignments={assignments}
                  href={`/admin/athletes/${athlete.id}/activity/${a.id}`}
                />
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="events" className="mt-0 min-h-0 md:flex-1 md:overflow-y-auto">
          {upcomingEvents.length === 0 ? empty(te.noEvents) : (
            <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
              {upcomingEvents.map((e) => <EventCard key={e.id} event={e} />)}
            </div>
          )}
        </TabsContent>

        <TabsContent value="zones" className="mt-0 min-h-0 md:flex-1 md:overflow-y-auto">
          <ZonesPanel key={athlete.id} athleteId={athlete.id} />
        </TabsContent>

        <TabsContent value="record" className="mt-0 min-h-0 md:flex-1">
          <AthleteRecord key={athlete.id} athleteId={athlete.id} />
          {isMobile && <ZonesPanel athleteId={athlete.id} className="mt-6" />}
        </TabsContent>
      </Tabs>

      <CalendarAssignDialog
        open={assignOpen}
        onOpenChange={setAssignOpen}
        selectedDate={new Date()}
        preSelectedAthleteId={athlete.id}
      />
    </AdminLayout>
  );
};

/** Share of the week's plan that is done */
const ComplianceRing = ({ value, label }: { value: number; label: string }) => (
  <div role="img" aria-label={label} className="relative h-[4.5rem] w-[4.5rem] shrink-0">
    <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90" aria-hidden>
      <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.4" className="stroke-foreground/10" />
      {value > 0 && (
        <circle cx="18" cy="18" r="15.9" fill="none" strokeWidth="3.4" strokeLinecap="round" pathLength={100} strokeDasharray={`${value} 100`} className="stroke-primary" />
      )}
    </svg>
    <span className="absolute inset-0 grid place-items-center text-sm font-bold tabular-nums">{value}%</span>
  </div>
);

/** A small list card; the title opens the tab with everything */
const Panel = ({ title, count, onOpen, children }: { title: string; count: number; onOpen: () => void; children: ReactNode }) => (
  <Card className="h-full min-h-0 border-border/50">
    <CardContent className="flex h-full min-h-0 flex-col gap-1.5 p-4">
      <button type="button" onClick={onOpen} className="flex items-center gap-2 text-left">
        <h3 className="font-display font-bold">{title}</h3>
        <span className="text-xs tabular-nums text-muted-foreground">{count}</span>
        <ChevronRight className="ml-auto h-4 w-4 text-muted-foreground" aria-hidden />
      </button>
      <div className="-mx-2 min-h-0 flex-1 overflow-y-auto">{children}</div>
    </CardContent>
  </Card>
);

export default AdminAthleteHistory;

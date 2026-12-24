import AthletePortalLayout from "@/components/athlete/AthletePortalLayout";
import { PushInvite } from "@/components/push/PushInvite";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { subscribeToAssignmentsByAthlete } from "@/services/workoutAssignmentsService";
import { subscribeToEventsByAthlete } from "@/services/athleteEventsService";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import type { AthleteEvent } from "@/types/athleteEvent";
import { ComingUp } from "@/components/athlete/ComingUp";
import LogExtraWorkoutSheet from "@/components/athlete/LogExtraWorkoutSheet";
import { TodayCard } from "@/components/athlete/TodayCard";
import { WeekStrip } from "@/components/athlete/WeekStrip";
import { useEventChatReminders } from "@/hooks/useEventChatReminders";
import { differenceInCalendarDays, endOfDay, isAfter, startOfDay } from "date-fns";
import { clearSessionDraft, loadSessionDraft } from "@/lib/sessionDraft";
import { useMemo, useState } from "react";
import { useEffect } from "react";
import { TodaySkeleton } from "@/components/feedback/skeletons";
import { todayState, weekSummary } from "@/utils/homePlan";

const AthleteHome = () => {
  const { user } = useAuth();
  const { t } = useLanguage();
  const [assignments, setAssignments] = useState<AssignmentWithWorkout[]>([]);
  const [events, setEvents] = useState<AthleteEvent[]>([]);
  const [logExtraOpen, setLogExtraOpen] = useState(false);
  const [toDiscard, setToDiscard] = useState<AssignmentWithWorkout | null>(null);
  // Bumped after discarding a draft, so the Today card re-reads localStorage
  const [draftVersion, setDraftVersion] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!user) return;

    const unsubscribe = subscribeToAssignmentsByAthlete(user.uid, (data) => {
      setAssignments(data);
      setLoading(false);
    });
    const unsubEvents = subscribeToEventsByAthlete(user.uid, setEvents);

    return () => {
      unsubscribe();
      unsubEvents();
    };
  }, [user]);

  const upcomingEvents = events.filter((e) => differenceInCalendarDays(e.eventDate, new Date()) >= 0);
  const nextEvent = upcomingEvents[0];

  useEventChatReminders(user?.uid, upcomingEvents);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const today = useMemo(() => todayState(assignments, loadSessionDraft), [assignments, draftVersion]);
  const week = useMemo(() => weekSummary(assignments), [assignments]);

  // First open workout after today (today's are on the Today card)
  const nextAfterToday = assignments
    .filter((a) => !a.completedAt && isAfter(a.scheduledDate, endOfDay(new Date())) && (today.kind !== "inProgress" || a.id !== today.assignment.id))
    .sort((a, b) => a.scheduledDate.getTime() - b.scheduledDate.getTime())[0];

  const th = t.athlete.home;

  const discardDraft = () => {
    if (!toDiscard) return;
    clearSessionDraft(toDiscard.id);
    setToDiscard(null);
    setDraftVersion((v) => v + 1);
  };

  if (loading) {
    return (
      <AthletePortalLayout>
        <TodaySkeleton className="px-4 pt-2" />
      </AthletePortalLayout>
    );
  }

  return (
    <AthletePortalLayout title={t.athlete.nav.home}>
      <div className="mx-auto flex min-h-[calc(100dvh-11rem-env(safe-area-inset-top))] max-w-2xl flex-col gap-4 px-4 pt-2">
        {/* Today's workout is the hero, and grows until the page fills the screen */}
        <TodayCard state={today} assignments={assignments} onDiscard={setToDiscard} onLogExtra={() => setLogExtraOpen(true)} />

        {/* One-line reminder, below the workout so it never pushes it down */}
        <PushInvite
          compact
          place="home-athlete"
          title={t.push.invite.homeTitle}
          description={t.push.invite.homeDescription}
        />

        <WeekStrip week={week} />

        {/* All events, and adding one, are under "You" */}
        <ComingUp workout={nextAfterToday} event={nextEvent} />
      </div>
      <ResponsiveConfirm
        open={!!toDiscard}
        onOpenChange={(open) => { if (!open) setToDiscard(null); }}
        title={th.todayCard.discardTitle}
        description={th.todayCard.discardDescription}
        confirmLabel={th.todayCard.discard}
        cancelLabel={t.common.cancel}
        destructive
        onConfirm={discardDraft}
      />
      {user && (
        <LogExtraWorkoutSheet
          open={logExtraOpen}
          onOpenChange={setLogExtraOpen}
          athleteId={user.uid}
          date={startOfDay(new Date())}
          assignments={assignments}
        />
      )}
    </AthletePortalLayout>
  );
};

export default AthleteHome;

import { Button } from "@/components/ui/button";
import { BackButton } from "@/components/BackButton";
import AthletePortalLayout from "@/components/athlete/AthletePortalLayout";
import AddEventSheet from "@/components/athlete/AddEventSheet";
import EventChecklistPanel from "@/components/athlete/EventChecklistPanel";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { getAthleteEventById, updateAthleteEvent } from "@/services/athleteEventsService";
import type { AthleteEvent } from "@/types/athleteEvent";
import { differenceInCalendarDays } from "date-fns";
import { Pencil } from "lucide-react";
import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { formatDate } from "@/lib/dates";
import { DetailSkeleton } from "@/components/feedback/skeletons";

const EventDetail = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { toast } = useToast();

  const [event, setEvent] = useState<AthleteEvent | null>(null);
  const [loading, setLoading] = useState(true);
  const [editOpen, setEditOpen] = useState(false);

  // Opened from a link or a notification there is nothing to go back to
  const goBack = () => (location.key === "default" ? navigate("/athlete/profile?tab=events") : navigate(-1));

  const load = async () => {
    if (!id) return;
    setLoading(true);
    try {
      const data = await getAthleteEventById(id);
      if (!data) {
        toast({ title: t.athlete.events.notFound, variant: "destructive" });
        navigate("/athlete/profile");
        return;
      }
      setEvent(data);
    } catch (err) {
      console.error(err);
      toast({ title: t.athlete.events.loadError, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  // Reload when edit sheet closes
  useEffect(() => {
    if (!editOpen && event) load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editOpen]);

  // Skeleton only until the first event arrives; reloads after an edit keep it on screen
  if (!event || !user) {
    return (
      <AthletePortalLayout title={t.athlete.events.title} hideBottomNav>
        <DetailSkeleton className="p-4" />
      </AthletePortalLayout>
    );
  }

  const daysUntil = differenceInCalendarDays(event.eventDate, new Date());
  const cd = t.athlete.events.countdown;
  const countdown =
    daysUntil < 0
      ? cd.daysAgo.replace("{{count}}", String(Math.abs(daysUntil)))
      : daysUntil === 0
      ? cd.todayShort
      : daysUntil === 1
      ? cd.tomorrowShort
      : cd.inDays.replace("{{count}}", String(daysUntil));

  // Shown at once; put back if it could not be saved
  const toggleGoal = async (goalId: string) => {
    const before = event.goals;
    const goals = before.map((g) => (g.id === goalId ? { ...g, achieved: !g.achieved } : g));
    setEvent({ ...event, goals });
    try {
      await updateAthleteEvent(event.id, { goals });
    } catch (err) {
      console.error(err);
      setEvent({ ...event, goals: before });
      toast({ title: t.athlete.events.saveFailed, variant: "destructive" });
    }
  };

  return (
    <AthletePortalLayout showHeader={false} hideBottomNav>
      {/* Own header, as on the workout page: one bar, not two */}
      <header className="sticky top-0 z-40 bg-background pt-[env(safe-area-inset-top)]">
        <div className="mx-auto flex h-14 max-w-lg items-center gap-3 px-4">
          <BackButton className="!h-10 w-10" onClick={goBack} />
          <div className="min-w-0 flex-1 text-center">
            <p className="truncate text-sm font-semibold">{t.athlete.events.types[event.type]}</p>
            <p className="text-xs text-muted-foreground first-letter:uppercase">{formatDate(event.eventDate, "long", language)}</p>
          </div>
          <Button type="button" variant="outline" size="icon" onClick={() => setEditOpen(true)} aria-label={t.athlete.events.editAriaLabel}>
            <Pencil />
          </Button>
        </div>
      </header>

      <div className="mx-auto w-full max-w-lg space-y-4 px-4 pt-3 pb-6">
        <div className="pt-2 text-center">
          <h1 className="text-2xl font-bold leading-tight text-balance wrap-break-word">{event.title}</h1>
          <p className="mt-1 font-semibold text-primary-ink">{countdown}</p>
        </div>

        {event.description && <p className="text-center text-muted-foreground text-balance whitespace-pre-wrap">{event.description}</p>}

        {event.goals.length > 0 && (
          <Card className="px-5 py-4">
            <h2 className="font-semibold">{t.athlete.events.goalsTitle}</h2>
            <ul className="mt-1">
              {event.goals.map((g) => (
                <li key={g.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-3">
                    <Checkbox checked={g.achieved} onCheckedChange={() => toggleGoal(g.id)} />
                    <span className={g.achieved ? "text-muted-foreground line-through" : undefined}>{g.text}</span>
                  </label>
                </li>
              ))}
            </ul>
          </Card>
        )}

        <EventChecklistPanel eventId={event.id} athleteId={user.uid} />
      </div>

      <AddEventSheet open={editOpen} onOpenChange={setEditOpen} athleteId={user.uid} event={event} onDeleted={goBack} />
    </AthletePortalLayout>
  );
};

export default EventDetail;

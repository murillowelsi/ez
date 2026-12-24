import { GlassSurface } from "@/components/glass/GlassSurface";
import { SportIcon } from "@/components/icons/sport-icons";
import { sportKey } from "@/components/timeline/sport";
import { useLanguage } from "@/contexts/LanguageContext";
import { formatDate } from "@/lib/dates";
import type { AthleteEvent } from "@/types/athleteEvent";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { eventCountdown } from "@/utils/eventCountdown";
import { isTomorrow } from "date-fns";
import { ChevronRight } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";

/** What comes after today in one card: the next workout and the next event, one row each */
export function ComingUp({ workout, event }: { workout?: AssignmentWithWorkout; event?: AthleteEvent }) {
  const { t, language } = useLanguage();
  const th = t.athlete.home;
  if (!workout && !event) return null;
  const sport = workout && `--sport-${sportKey(workout.workout.type)}`;

  return (
    <section aria-labelledby="home-next-title">
      <h2 id="home-next-title" className="mb-2 px-1 text-base font-bold">{th.nextTitle}</h2>
      <GlassSurface>
        <div className="py-1.5">
        {workout && (
          <Row
            to={`/athlete/workout/${workout.id}`}
            tile={
              <span className="grid size-11 place-items-center rounded-xl" style={{ backgroundColor: `hsl(var(${sport}) / 0.14)`, color: `hsl(var(${sport}))` }}>
                <SportIcon type={workout.workout.type} className="h-[26px] w-[26px]" aria-hidden />
              </span>
            }
            title={workout.workout.name}
            detail={isTomorrow(workout.scheduledDate) ? th.todayCard.tomorrow : formatDate(workout.scheduledDate, "weekdayShort", language)}
          />
        )}
        {event && (
          <Row
            to={`/athlete/events/${event.id}`}
            tile={
              <span className="flex size-11 flex-col items-center justify-center rounded-xl bg-primary text-primary-foreground">
                <span className="text-[9px] font-bold uppercase leading-none tracking-wider">{formatDate(event.eventDate, "month", language)}</span>
                <span className="mt-0.5 font-display text-lg font-extrabold leading-none">{event.eventDate.getDate()}</span>
              </span>
            }
            title={event.title}
            detail={eventCountdown(event.eventDate, t.athlete.events.countdown).toLowerCase()}
          />
        )}
        </div>
      </GlassSurface>
    </section>
  );
}

function Row({ to, tile, title, detail }: { to: string; tile: ReactNode; title: string; detail: string }) {
  return (
    <Link to={to} state={{ back: true }} className="flex items-center gap-3 px-4 py-2 focus-visible:outline-hidden focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring">
      <span className="shrink-0">{tile}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-semibold">{title}</span>
        <span className="block truncate text-[13px] text-muted-foreground first-letter:uppercase">{detail}</span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

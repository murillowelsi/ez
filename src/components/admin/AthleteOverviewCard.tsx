import { CachedAvatar } from "@/components/ui/cached-avatar";
import { Card, CardContent } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { type WorkoutType } from "@/types/workout";
import type { User } from "@/types/user";
import { formatHours } from "@/utils/workoutDuration";
import { modalityAccent } from "@/utils/modalityColors";
import { Dumbbell } from "lucide-react";
import { GrBike, GrRun, GrSwim } from "react-icons/gr";
import { Link } from "react-router-dom";

const modalityIcons = {
  running: GrRun,
  cycling: GrBike,
  swimming: GrSwim,
  strength: Dumbbell,
} as const;

export interface AthleteAggregate {
  athlete: User;
  totalPlanned: number;
  totalCompleted: number;
  perType: Record<WorkoutType, { planned: number; completed: number }>;
}

interface Props {
  agg: AthleteAggregate;
}

const AthleteOverviewCard = ({ agg }: Props) => {
  const { t } = useLanguage();
  const tp = t.athlete.profile;
  const weekPct =
    agg.totalPlanned > 0 ? Math.min(100, Math.round((agg.totalCompleted / agg.totalPlanned) * 100)) : 0;
  const activeTypes = (["running", "cycling", "swimming", "strength"] as WorkoutType[]).filter(
    (type) => agg.perType[type].planned > 0 || agg.perType[type].completed > 0
  );

  return (
    <Link to={`/admin/athletes/${agg.athlete.id}`} className="block group">
      <Card className="h-full border-border/50 transition-all hover:shadow-lg hover:border-primary/30">
        <CardContent className="p-3 space-y-3">
          <div className="flex items-center gap-2.5 pr-10">
            <CachedAvatar
              src={agg.athlete.photoURL}
              alt={agg.athlete.displayName}
              fallback={agg.athlete.displayName.charAt(0).toUpperCase()}
              className="h-9 w-9 ring-2 ring-primary/20"
              fallbackClassName="bg-primary text-primary-foreground font-semibold"
            />
            <div className="min-w-0 flex-1">
              <p className="font-display font-bold leading-tight truncate">{agg.athlete.displayName}</p>
              <p className="text-xs text-muted-foreground truncate">{agg.athlete.email}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            {/* Week total as a ring; the time sits under it */}
            <div className="flex shrink-0 flex-col items-center gap-1">
              <div className="relative h-16 w-16">
                <svg viewBox="0 0 36 36" className="h-full w-full -rotate-90" aria-hidden>
                  <circle cx="18" cy="18" r="15.5" fill="none" strokeWidth="3.5" className="stroke-muted" />
                  {weekPct > 0 && (
                    <circle
                      cx="18"
                      cy="18"
                      r="15.5"
                      fill="none"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      pathLength={100}
                      strokeDasharray={`${weekPct} 100`}
                      className="stroke-primary"
                    />
                  )}
                </svg>
                <span className="absolute inset-0 flex items-center justify-center font-display text-sm font-extrabold tabular-nums">
                  {agg.totalPlanned > 0 ? `${weekPct}%` : "–"}
                </span>
              </div>
              <span className="text-[10px] uppercase tracking-wider font-semibold text-muted-foreground">
                {tp.stats.thisWeek}
              </span>
            </div>

            {/* Only the sports that have something planned or done */}
            <ul className="min-w-0 flex-1 space-y-1.5">
              {activeTypes.map((type) => {
                const Icon = modalityIcons[type];
                const { planned, completed } = agg.perType[type];
                return (
                  <li key={type} className="flex items-center gap-2 text-xs">
                    <Icon className="h-3.5 w-3.5 shrink-0" style={{ color: modalityAccent(type) }} aria-hidden />
                    <span className="sr-only">{tp.modalities[type]}</span>
                    <span className="truncate tabular-nums" title={tp.modalities[type]}>
                      <span className="font-semibold">{formatHours(completed)}</span>
                      <span className="text-muted-foreground"> / {formatHours(planned)}</span>
                    </span>
                  </li>
                );
              })}
              {activeTypes.length === 0 && <li className="text-xs text-muted-foreground">–</li>}
            </ul>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default AthleteOverviewCard;

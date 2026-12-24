import { ActionMenu } from "@/components/ui/action-menu";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import AthletePortalLayout from "@/components/athlete/AthletePortalLayout";
import { ListItemCard } from "@/components/shared/ListItemCard";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/glass/AppButton";
import { Card, CardContent } from "@/components/ui/card";
import { GlassTabs } from "@/components/liquid-glass/glass-tabs";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { subscribeToAssignmentsByAthlete, markAssignmentSkipped, unmarkAssignmentSkipped, deleteAssignment } from "@/services/workoutAssignmentsService";
import { getUserById } from "@/services/usersService";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { startOfDay } from "date-fns";
import { cn } from "@/lib/utils";
import { formatDistance } from "@/utils/activityFormat";
import { GrSwim, GrBike, GrRun } from "react-icons/gr";
import {
  Check,
  ChevronRight,
  Dumbbell,
  Ellipsis,
  Heart,
  Loader2,
  MapPin,
  PlayCircle,
  RotateCcw,
  Search,
  Timer,
  Trash2,
  XCircle,
  Zap,
} from "lucide-react";
import { Fragment, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { formatDate } from "@/lib/dates";
import { ListSkeleton } from "@/components/feedback/skeletons";

const formatTime = (seconds: number) => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  const secs = seconds % 60;
  if (hrs > 0) return `${hrs}:${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  return `${mins}:${secs.toString().padStart(2, "0")}`;
};

const workoutTypeIcons: Record<string, React.ElementType> = {
  running: GrRun,
  cycling: GrBike,
  swimming: GrSwim,
  strength: Dumbbell,
};

const workoutTypeColors: Record<string, string> = {
  running: "#3b82f6",
  cycling: "#22c55e",
  swimming: "#06b6d4",
  strength: "#f97316",
};

const AthleteWorkoutsList = () => {
  const { user } = useAuth();
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const [displayName, setDisplayName] = useState<string>("");
  const [assignments, setAssignments] = useState<AssignmentWithWorkout[]>([]);
  const [loading, setLoading] = useState(true);

  const initialFilter = (searchParams.get("filter") ?? "pending") as "all" | "pending" | "completed" | "skipped";
  const [filter, setFilter] = useState<"all" | "pending" | "completed" | "skipped">(initialFilter);

  useEffect(() => {
    if (!user) return;

    getUserById(user.uid).then((userData) => {
      if (userData) setDisplayName(userData.displayName || "Athlete");
    });

    const unsubscribe = subscribeToAssignmentsByAthlete(user.uid, (data) => {
      setAssignments(data);
      setLoading(false);
    });

    return unsubscribe;
  }, [user]);

  const [search, setSearch] = useState("");
  const [removing, setRemoving] = useState<AssignmentWithWorkout | null>(null);
  const [actioning, setActioning] = useState<string | null>(null);

  const handleMarkSkipped = async (assignment: AssignmentWithWorkout) => {
    setActioning(assignment.id);
    try {
      await markAssignmentSkipped(assignment.id);
      setAssignments((prev) => prev.map((a) =>
        a.id === assignment.id ? { ...a, skipped: true, completedAt: null, completionPercentage: undefined } : a
      ));
      toast({ title: t.athlete.workouts.markedNotDone });
    } catch {
      toast({ title: t.common.error, variant: "destructive" });
    } finally {
      setActioning(null);
    }
  };

  const handleUnmarkSkipped = async (assignment: AssignmentWithWorkout) => {
    setActioning(assignment.id);
    try {
      await unmarkAssignmentSkipped(assignment.id);
      setAssignments((prev) => prev.map((a) =>
        a.id === assignment.id ? { ...a, skipped: false } : a
      ));
      toast({ title: t.athlete.workouts.reopened });
    } catch {
      toast({ title: t.common.error, variant: "destructive" });
    } finally {
      setActioning(null);
    }
  };

  const handleRemoveExtra = async (assignment: AssignmentWithWorkout) => {
    setActioning(assignment.id);
    try {
      await deleteAssignment(assignment.id);
      setAssignments((prev) => prev.filter((a) => a.id !== assignment.id));
      toast({ title: t.athlete.workouts.extraRemoved });
      setRemoving(null);
    } catch {
      toast({ title: t.common.error, variant: "destructive" });
    } finally {
      setActioning(null);
    }
  };

  const todayStart = startOfDay(new Date());
  const isOverdue = (a: AssignmentWithWorkout) => !a.completedAt && !a.skipped && a.scheduledDate < todayStart;

  // Filter assignments
  const matchingAssignments = assignments.filter((a) => {
    if (filter === "pending" && (a.completedAt || a.skipped)) return false;
    if (filter === "completed" && !a.completedAt) return false;
    if (filter === "skipped" && !a.skipped) return false;
    if (search.trim() && !a.workout.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  // Pending: today and upcoming first (soonest first), then overdue (most recent first)
  const filteredAssignments =
    filter === "pending"
      ? [
          ...matchingAssignments.filter((a) => !isOverdue(a)),
          ...matchingAssignments.filter(isOverdue).sort((a, b) => b.scheduledDate.getTime() - a.scheduledDate.getTime()),
        ]
      : matchingAssignments;
  const firstOverdueId = filter === "pending" ? filteredAssignments.find(isOverdue)?.id : undefined;

  // Stats
  const pendingWorkouts = assignments.filter((a) => !a.completedAt && !a.skipped).length;

  if (loading) {
    return (
      <AthletePortalLayout title={t.athlete.workouts.title}>
        <ListSkeleton className="p-4" />
      </AthletePortalLayout>
    );
  }

  return (
    <AthletePortalLayout title={t.athlete.workouts.title}>
      <div className="mx-auto max-w-2xl space-y-4 p-4">
        <div className="relative">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder={t.athlete.workouts.searchPlaceholder}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="rounded-full pl-10 text-base"
          />
        </div>

        <GlassTabs
          aria-label={t.athlete.workouts.title}
          value={filter}
          onValueChange={(v) => setFilter(v as typeof filter)}
          options={[
            { value: "all", label: t.athlete.workouts.tabAll },
            { value: "pending", label: `${t.athlete.workouts.tabPending}${pendingWorkouts ? ` ${pendingWorkouts}` : ""}` },
            { value: "completed", label: t.athlete.workouts.tabDone },
            { value: "skipped", label: t.athlete.workouts.tabNotDone },
          ]}
          className="!flex w-full [&>:not(canvas):not(svg)]:min-w-0 [&>:not(canvas):not(svg)]:flex-1 [&>:not(canvas):not(svg)]:!px-0"
        />

        {/* Workouts List */}
        {filteredAssignments.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center">
              <Dumbbell className="h-12 w-12 mx-auto text-muted-foreground mb-3" />
              <p className="text-muted-foreground">
                {filter === "pending"
                  ? t.athlete.workouts.noPending
                  : filter === "completed"
                    ? t.athlete.workouts.noCompleted
                    : t.athlete.workouts.noAssigned}
              </p>
            </CardContent>
          </Card>
        ) : (
          <div className="flex flex-col gap-2">
            {filteredAssignments.map((assignment) => {
              const workout = assignment.workout;
              const Icon = workoutTypeIcons[workout.type] || GrRun;
              const isCompleted = !!assignment.completedAt;

              const isSkipped = !!assignment.skipped;
              const color = isCompleted ? "#22c55e" : isSkipped ? "#ef4444" : (workoutTypeColors[workout.type] ?? "#8b5cf6");
              const badgeLabel = isCompleted
                ? (assignment.completionPercentage != null ? `${assignment.completionPercentage}%` : t.athlete.workouts.done)
                : undefined;
              return (
                <Fragment key={assignment.id}>
                {assignment.id === firstOverdueId && (
                  <p className="pt-3 pb-1 px-1 text-xs font-semibold uppercase tracking-wide text-destructive-ink">
                    {t.athlete.workouts.overdue}
                  </p>
                )}
                <ListItemCard
                  to={`/athlete/workout/${assignment.id}`}
                  icon={isCompleted ? <Check className="h-5 w-5" /> : isSkipped ? <XCircle className="h-5 w-5" /> : <Icon className="h-5 w-5" />}
                  iconStyle={{ backgroundColor: `${color}1a`, color }}
                  title={workout.name}
                  titleClassName={isSkipped ? "line-through text-muted-foreground" : undefined}
                  subtitle={
                    <div className="mt-0.5 text-xs text-muted-foreground">
                      <div className="flex items-center gap-2">
                        <span className={cn(isOverdue(assignment) && "text-destructive-ink font-medium")}>
                          {formatDate(assignment.scheduledDate, "short", language)}
                        </span>
                        {assignment.selfLogged && (
                          <Badge variant="outline" className="text-[10px] px-1.5 py-0">{t.athlete.home.extra}</Badge>
                        )}
                        <span>·</span>
                        <span>
                          {workout.type === "strength"
                            ? `${workout.exercises?.length || 0} ${t.athlete.workouts.exercises}`
                            : `${workout.stages.length} ${t.athlete.workouts.stages}`}
                        </span>
                      </div>
                      {isCompleted && assignment.activityData && Object.keys(assignment.activityData).length > 0 && (
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-1">
                          {assignment.activityData.elapsedTime !== undefined && (
                            <span className="flex items-center gap-1">
                              <Timer className="h-3 w-3" />
                              {formatTime(assignment.activityData.elapsedTime)}
                            </span>
                          )}
                          {assignment.activityData.distance !== undefined && (
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {formatDistance(assignment.activityData.distance, workout.type)}
                            </span>
                          )}
                          {assignment.activityData.avgHeartRate !== undefined && (
                            <span className="flex items-center gap-1">
                              <Heart className="h-3 w-3" />
                              {assignment.activityData.avgHeartRate} bpm
                            </span>
                          )}
                          {assignment.activityData.avgPace !== undefined && (
                            <span className="flex items-center gap-1">
                              <Timer className="h-3 w-3" />
                              {formatTime(assignment.activityData.avgPace)}{workout.type === "swimming" ? "/100m" : "/km"}
                            </span>
                          )}
                          {assignment.activityData.avgSpeed !== undefined && (
                            <span className="flex items-center gap-1">
                              <Zap className="h-3 w-3" />
                              {assignment.activityData.avgSpeed} km/h
                            </span>
                          )}
                        </div>
                      )}
                    </div>
                  }
                  right={
                    badgeLabel && (
                      <Badge variant="outline" className="border-transparent text-xs font-semibold" style={{ backgroundColor: `${color}18`, color }}>
                        {badgeLabel}
                      </Badge>
                    )
                  }
                  actions={
                    <ActionMenu
                      title={workout.name}
                      items={[
                        { icon: PlayCircle, label: t.athlete.workouts.resumeWorkout, onClick: () => { window.location.href = `/athlete/workout/${assignment.id}/session`; }, hidden: workout.type !== "strength" },
                        { icon: XCircle, label: t.athlete.workouts.markAsNotDone, onClick: () => handleMarkSkipped(assignment), hidden: isSkipped || assignment.selfLogged },
                        { icon: RotateCcw, label: t.athlete.workouts.markAsPending, onClick: () => handleUnmarkSkipped(assignment), hidden: !isSkipped },
                        { icon: Trash2, label: t.athlete.workouts.removeExtra, onClick: () => setRemoving(assignment), destructive: true, hidden: !assignment.selfLogged },
                      ]}
                    >
                      <Button type="button" variant="outline" size="icon" className="shrink-0" aria-label={`${t.common.actions}: ${workout.name}`}>
                      {actioning === assignment.id
                        ? <Loader2 className="h-4 w-4 animate-spin" />
                        : <Ellipsis className="h-4 w-4" />}
                    </Button>
                    </ActionMenu>
                  }
                />
                </Fragment>
              );
            })}
          </div>
        )}
      </div>

      <ResponsiveConfirm
        open={!!removing}
        onOpenChange={(open) => !open && setRemoving(null)}
        title={t.athlete.workouts.removeExtra}
        description={t.athlete.workouts.removeExtraDescription.replace("{{name}}", removing?.workout.name ?? "")}
        confirmLabel={t.common.remove}
        destructive
        loading={!!removing && actioning === removing.id}
        onConfirm={() => removing && handleRemoveExtra(removing)}
      />
    </AthletePortalLayout>
  );
};

export default AthleteWorkoutsList;

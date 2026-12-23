import { GlassButton } from "@/components/liquid-glass";
import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { collection, getDocs, query, where } from "firebase/firestore";
import { db } from "@/lib/firebase";
import AdminLayout from "@/components/AdminLayout";
import { BackButton } from "@/components/BackButton";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { SOFT_BUTTON } from "@/components/admin/dashboard/styles";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { getTeamById } from "@/services/teamsService";
import { getUserById } from "@/services/usersService";
import { getWorkoutById } from "@/services/workoutsService";
import type { Team } from "@/types/team";
import type { User } from "@/types/user";
import type { Workout } from "@/types/workout";
import { resolveScheduledDate } from "@/utils/scheduledDay";
import type { WorkoutAssignment, WorkoutAssignmentDocument } from "@/types/workoutAssignment";
import { format, startOfDay } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { formatDate } from "@/lib/dates";
import { TableSkeleton } from "@/components/feedback/skeletons";

const STATUS_PILL = {
  done: "bg-success-ink/15 text-success-ink",
  skipped: "bg-destructive/15 text-destructive-ink",
  late: "bg-warning-ink/15 text-warning-ink",
  planned: "bg-foreground/10 text-muted-foreground",
};

// Format seconds as mm:ss
function formatTime(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function isCardioWorkout(workout: Workout | undefined): boolean {
  return !!workout && ["running", "cycling", "swimming"].includes(workout.type);
}

export default function AdminTeamStats() {
  const { teamId } = useParams<{ teamId: string }>();
  const navigate = useNavigate();
  const { toast } = useToast();
  const { t, language } = useLanguage();

  const [loading, setLoading] = useState(true);
  const [team, setTeam] = useState<Team | null>(null);
  const [members, setMembers] = useState<User[]>([]);
  const [assignments, setAssignments] = useState<WorkoutAssignment[]>([]);
  const [workoutMap, setWorkoutMap] = useState<Map<string, Workout>>(new Map());

  // Sorted list of unique dates (as ISO date strings "YYYY-MM-DD")
  const [dateDays, setDateDays] = useState<string[]>([]);
  const [selectedDay, setSelectedDay] = useState<string>("");

  useEffect(() => {
    if (!teamId) return;
    let cancelled = false;

    const load = async () => {
      try {
        const t = await getTeamById(teamId);
        if (cancelled) return;
        if (!t) { navigate("/admin/teams"); return; }
        setTeam(t);

        if (t.memberIds.length === 0) { setLoading(false); return; }

        const memberResults = await Promise.all(
          t.memberIds.map((uid) => getUserById(uid))
        );
        if (cancelled) return;
        setMembers(memberResults.filter((u): u is User => u !== null));

        const q = query(
          collection(db, "workoutAssignments"),
          where("athleteId", "in", t.memberIds)
        );
        const snap = await getDocs(q);
        const allAssignments: WorkoutAssignment[] = snap.docs.map((d) => {
          const data = d.data() as WorkoutAssignmentDocument;
          return {
            id: d.id,
            workoutId: data.workoutId,
            athleteId: data.athleteId,
            scheduledDate: resolveScheduledDate(data.scheduledDay, data.scheduledDate),
            assignedBy: data.assignedBy,
            completedAt: data.completedAt?.toDate() || null,
            completionPercentage: data.completionPercentage,
            skipped: data.skipped,
            selfLogged: data.selfLogged,
            totalTime: data.totalTime,
            progressData: data.progressData,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
          };
        });
        if (cancelled) return;
        setAssignments(allAssignments);

        // Resolve unique workouts
        const uniqueWorkoutIds = [...new Set(allAssignments.map((a) => a.workoutId))];
        const workouts = await Promise.all(uniqueWorkoutIds.map((id) => getWorkoutById(id)));
        if (cancelled) return;
        const wMap = new Map<string, Workout>();
        workouts.forEach((w) => { if (w) wMap.set(w.id, w); });
        setWorkoutMap(wMap);

        // Build sorted unique days (most recent first)
        const daySet = new Set<string>();
        allAssignments.forEach((a) => {
          daySet.add(format(startOfDay(a.scheduledDate), "yyyy-MM-dd"));
        });
        const sortedDays = [...daySet].sort((a, b) => b.localeCompare(a));
        setDateDays(sortedDays);
        // Open on the latest day that has already happened, not on a future one
        const today = format(new Date(), "yyyy-MM-dd");
        const initial = sortedDays.find((day) => day <= today) ?? sortedDays[sortedDays.length - 1];
        if (initial) setSelectedDay(initial);
      } catch {
        if (cancelled) return;
        toast({ title: t.common.error, description: t.admin.teamStats.noAssignments, variant: "destructive" });
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [teamId]);

  // Assignments for the selected day, grouped by member
  // member -> list of assignments (there may be multiple workouts on same day)
  const assignmentsForDay = assignments.filter(
    (a) => format(startOfDay(a.scheduledDate), "yyyy-MM-dd") === selectedDay
  );

  // Build a map: memberId -> WorkoutAssignment[] for that day
  const memberDayMap = new Map<string, WorkoutAssignment[]>();
  assignmentsForDay.forEach((a) => {
    const list = memberDayMap.get(a.athleteId) ?? [];
    list.push(a);
    memberDayMap.set(a.athleteId, list);
  });

  if (loading) {
    return (
      <AdminLayout>
        <TableSkeleton className="p-4 md:p-8" cols={3} />
      </AdminLayout>
    );
  }

  if (!team) return null;

  // dateDays runs from the newest to the oldest
  const dayIndex = dateDays.indexOf(selectedDay);
  const total = assignmentsForDay.length;
  const done = assignmentsForDay.filter((a) => a.completedAt).length;

  return (
    <AdminLayout>
      <div className="p-4 md:p-6 space-y-4">
        <div className="flex flex-wrap items-center gap-3">
          <BackButton onClick={() => navigate(`/admin/teams/${team.id}`)} />
          {team.photoURL && (
            <img src={team.photoURL} alt="" className="h-11 w-11 shrink-0 rounded-full object-cover" />
          )}
          <div className="min-w-0 flex-1 basis-0">
            <h1 className="truncate text-xl font-bold md:text-2xl">{team.name}</h1>
            <p className="truncate text-sm text-muted-foreground">{t.admin.teamStats.description}</p>
          </div>
          {members.length > 0 && dayIndex >= 0 && (
            <div className="flex w-full items-center gap-2 md:w-auto">
              <GlassButton
                className="!h-11 w-11 !px-0"
                aria-label={t.admin.calendar.previous}
                disabled={dayIndex === dateDays.length - 1}
                onClick={() => setSelectedDay(dateDays[dayIndex + 1])}
                icon={<ChevronLeft />}
              />
              <Select value={selectedDay} onValueChange={setSelectedDay}>
                <SelectTrigger className={cn(SOFT_BUTTON, "min-w-0 flex-1 px-4 md:w-60 md:flex-none")} aria-label={t.admin.teamStats.selectDate}>
                  <SelectValue placeholder={t.admin.teamStats.chooseDate} />
                </SelectTrigger>
                <SelectContent>
                  {dateDays.map((day) => (
                    <SelectItem key={day} value={day}>
                      {formatDate(new Date(day + "T00:00:00"), "weekday", language)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <GlassButton
                className="!h-11 w-11 !px-0"
                aria-label={t.admin.calendar.next}
                disabled={dayIndex === 0}
                onClick={() => setSelectedDay(dateDays[dayIndex - 1])}
                icon={<ChevronRight />}
              />
            </div>
          )}
        </div>

        {members.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.admin.teamStats.noMembers}</p>
        ) : dateDays.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t.admin.teamStats.noAssignments}</p>
        ) : (
          <>
            <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.04] p-4">
              <p className="text-sm font-medium tabular-nums">
                {t.admin.teamStats.summary.replace("{{done}}", String(done)).replace("{{total}}", String(total))}
              </p>
              <div className="mt-2 h-2 overflow-hidden rounded-full bg-foreground/10">
                <div className="h-full rounded-full bg-primary transition-[width]" style={{ width: `${total ? (done / total) * 100 : 0}%` }} />
              </div>
            </div>

            <ul className="divide-y divide-foreground/10 overflow-hidden rounded-2xl border border-foreground/10 bg-foreground/[0.04]">
              {members.map((member) => {
                const rows = memberDayMap.get(member.id) ?? [];
                return (
                  <li key={member.id} className="flex items-start gap-3 p-3 md:px-4">
                    <CachedAvatar
                      src={member.photoURL}
                      alt=""
                      fallback={member.displayName.charAt(0).toUpperCase()}
                      className="h-10 w-10"
                    />
                    <div className="min-w-0 flex-1">
                      {rows.length === 0 ? (
                        <div className="flex min-h-10 flex-wrap items-center justify-between gap-2">
                          <p className="truncate font-medium">{member.displayName}</p>
                          <span className="text-sm text-muted-foreground">{t.admin.teamStats.notAssigned}</span>
                        </div>
                      ) : (
                        rows.map((assignment) => {
                          const workout = workoutMap.get(assignment.workoutId);
                          const status = assignment.completedAt
                            ? "done"
                            : assignment.skipped
                              ? "skipped"
                              : !assignment.selfLogged && assignment.scheduledDate < startOfDay(new Date())
                                ? "late"
                                : "planned";
                          const label = status === "done" ? t.admin.teamStats.completed : t.admin.calendar.legend[status];

                          let detail = "";
                          if (assignment.completedAt) {
                            detail = isCardioWorkout(workout)
                              ? formatDate(assignment.completedAt, "dateTime", language)
                              : [
                                  assignment.completionPercentage !== undefined && `${Math.round(assignment.completionPercentage)}%`,
                                  assignment.totalTime !== undefined && formatTime(assignment.totalTime),
                                ]
                                  .filter(Boolean)
                                  .join(" · ");
                          }

                          return (
                            <div key={assignment.id} className="flex min-h-10 flex-wrap items-center justify-between gap-2">
                              <div className="min-w-0">
                                <p className="truncate font-medium">{member.displayName}</p>
                                <p className="truncate text-sm text-muted-foreground">{workout?.name ?? "—"}</p>
                              </div>
                              <div className="flex items-center gap-3">
                                {detail && <span className="text-sm tabular-nums text-muted-foreground">{detail}</span>}
                                <span className={cn("rounded-full px-3 py-1 text-sm font-medium", STATUS_PILL[status])}>{label}</span>
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </div>
    </AdminLayout>
  );
}

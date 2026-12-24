import { BackButton } from "@/components/BackButton";
import AdminLayout from "@/components/AdminLayout";
import AthletePortalLayout from "@/components/athlete/AthletePortalLayout";
import { cn } from "@/lib/utils";
import EditActivitySheet from "@/components/athlete/EditActivitySheet";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/glass/AppButton";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { deleteAssignment, subscribeToAssignmentsByAthlete } from "@/services/workoutAssignmentsService";
import { ActionMenu } from "@/components/ui/action-menu";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { useToast } from "@/hooks/use-toast";
import { getPublicProfile } from "@/services/usersService";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { modalityAccent } from "@/utils/modalityColors";
import { computeStrengthVolume } from "@/utils/strengthStats";
import {
  formatDistance,
  formatHeartRate,
  formatPace,
  formatSpeed,
  formatTimeShort,
} from "@/utils/activityFormat";
import { Dumbbell, MoreHorizontal, Pencil, Trash2 } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { SessionResults } from "@/components/workout/SessionResults";
import { GrSwim, GrBike, GrRun } from "react-icons/gr";
import { useNavigate, useParams } from "react-router-dom";
import { formatDate } from "@/lib/dates";
import { DetailSkeleton } from "@/components/feedback/skeletons";

const icons = {
  running: GrRun,
  cycling: GrBike,
  swimming: GrSwim,
  strength: Dumbbell,
} as const;

const METRIC_COLUMNS = ["", "grid-cols-1", "grid-cols-2", "grid-cols-3", "grid-cols-2 sm:grid-cols-4", "grid-cols-2 sm:grid-cols-5"];

const ActivityDetail = () => {
  // Coach route (/admin/athletes/:athleteId/activity/:id) shows an athlete's
  // session read-only inside the admin layout; the athlete route shows their own.
  const { id, athleteId } = useParams<{ id: string; athleteId?: string }>();
  const isCoachView = !!athleteId;
  const navigate = useNavigate();
  const { user, photoURL: ownPhotoURL } = useAuth();
  const [athletePhotoURL, setAthletePhotoURL] = useState<string | null>(null);
  const photoURL = isCoachView ? athletePhotoURL : ownPhotoURL;
  const Layout = isCoachView ? CoachLayout : AthletePortalLayout;
  const { t, language } = useLanguage();
  const ta = t.athlete.activity;
  const lang = language === "pt" ? "pt" : "en";
  const [assignment, setAssignment] = useState<AssignmentWithWorkout | null>(null);
  const [history, setHistory] = useState<AssignmentWithWorkout[]>([]);
  const [displayName, setDisplayName] = useState("");
  const [editOpen, setEditOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!assignment) return;
    setDeleting(true);
    try {
      await deleteAssignment(assignment.id);
      toast({ title: ta.removed });
      navigate("/athlete/profile");
    } catch (e) {
      console.error(e);
      toast({ title: ta.removeFailed, variant: "destructive" });
    } finally {
      setDeleting(false);
    }
  };

  useEffect(() => {
    if (!user) return;
    const ownerId = athleteId ?? user.uid;
    getPublicProfile(ownerId).then((u) => {
      if (!u) return;
      setDisplayName(u.displayName || "Athlete");
      setAthletePhotoURL(u.photoURL ?? null);
    });
    const unsub = subscribeToAssignmentsByAthlete(ownerId, (data) => {
      setAssignment(data.find((a) => a.id === id) || null);
      setHistory(data);
    });
    return unsub;
  }, [user, id, athleteId]);

  if (!assignment) {
    return (
      <Layout showHeader={false}>
        <DetailSkeleton className="p-4" label={ta.loading} />
      </Layout>
    );
  }

  const type = assignment.workout.type;
  const Icon = icons[type];
  const color = modalityAccent(type);
  const data = assignment.activityData;
  const finishedAt = assignment.completedAt || assignment.scheduledDate;

  const isStrength = type === "strength";
  const isCycle = type === "cycling";

  const sets = (assignment.progressData ?? []).flatMap((ex) => ex.sets);
  const { volume } = computeStrengthVolume(assignment.progressData);
  const heartRate = data?.avgHeartRate != null && { label: ta.metrics.avgHr, value: formatHeartRate(data.avgHeartRate) };
  // Only what was recorded: an empty tile says nothing
  const metrics = (isStrength
    ? [
        assignment.totalTime != null && { label: ta.metrics.totalTime, value: formatTimeShort(assignment.totalTime) },
        sets.length > 0 && { label: ta.metrics.sets, value: `${sets.filter((s) => s.completed).length}/${sets.length}` },
        volume > 0 && { label: ta.metrics.volume, value: `${Math.round(volume).toLocaleString(lang === "pt" ? "pt-BR" : "en")} kg` },
      ]
    : [
        data?.distance != null && { label: ta.metrics.distance, value: formatDistance(data.distance, type) },
        data?.elapsedTime != null && { label: ta.metrics.time, value: formatTimeShort(data.elapsedTime) },
        isCycle
          ? data?.avgSpeed != null && { label: ta.metrics.avgSpeed, value: formatSpeed(data.avgSpeed) }
          : data?.avgPace != null && { label: ta.metrics.avgPace, value: formatPace(data.avgPace, type) },
        heartRate,
        isCycle && data?.avgPower != null && { label: ta.metrics.avgPower, value: `${Math.round(data.avgPower)} W` },
      ]
  ).filter((m) => !!m);

  const stageTimes = isStrength ? [] : (data?.stageTimes ?? []).filter((s) => assignment.workout.stages[s.stageIndex]);
  const hasResults = isStrength || assignment.rpe !== undefined || !!assignment.athleteNotes || assignment.skipped;

  return (
    <Layout showHeader={false}>
      <header className={cn(!isCoachView && "sticky top-0 z-30 bg-background pt-[env(safe-area-inset-top)]")}>
        <div className="mx-auto flex h-14 max-w-2xl items-center gap-3 px-4">
          <BackButton className="!h-10 w-10" onClick={() => navigate(-1)} />
          <h1 className="line-clamp-2 min-w-0 flex-1 text-center font-display text-[17px] font-bold leading-tight text-balance">{assignment.workout.name}</h1>
          {isCoachView ? (
            <span aria-hidden className="w-10 shrink-0" />
          ) : (
            <ActionMenu items={[
              ...(isStrength ? [] : [{ icon: Pencil, label: t.common.edit, onClick: () => setEditOpen(true) }]),
              { icon: Trash2, label: ta.remove, destructive: true, onClick: () => setDeleteOpen(true) },
            ]}>
              <Button variant="outline" size="icon" className="!h-10 w-10 shrink-0" aria-label={t.common.actions}>
                <MoreHorizontal className="h-5 w-5" />
              </Button>
            </ActionMenu>
          )}
        </div>
      </header>

      <div className="mx-auto max-w-2xl space-y-3 px-4 pt-2 pb-4">
        {/* When it was, and what it came to */}
        <Card className="p-5">
          <div className="flex items-center gap-3">
            {isCoachView ? (
              <CachedAvatar
                src={photoURL}
                alt={displayName}
                fallback={displayName.charAt(0).toUpperCase()}
                className="h-11 w-11 shrink-0"
                fallbackClassName="bg-primary text-primary-foreground font-semibold"
              />
            ) : (
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full" style={{ backgroundColor: `color-mix(in srgb, ${color} 18%, transparent)`, color }}>
                <Icon className="h-5 w-5" aria-hidden />
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold first-letter:uppercase">
                {isCoachView ? displayName : formatDate(finishedAt, "weekdayLong", lang)}
              </p>
              <p className="truncate text-[13px] text-muted-foreground first-letter:uppercase">
                {[
                  isCoachView ? formatDate(finishedAt, "weekdayShort", lang) : null,
                  assignment.completedAt ? formatDate(finishedAt, "time", lang) : null,
                  assignment.selfLogged ? ta.extra : null,
                ].filter(Boolean).join(" · ")}
              </p>
            </div>
          </div>

          {metrics.length > 0 && (
            <dl className={cn("mt-5 grid gap-x-4 gap-y-4", METRIC_COLUMNS[metrics.length])}>
              {metrics.map((m) => (
                <div key={m.label} className="max-sm:nth-5:col-span-2 flex min-w-0 flex-col-reverse justify-end gap-1">
                  <dt className="text-[13px] leading-tight text-muted-foreground">{m.label}</dt>
                  <dd className="font-display text-2xl font-extrabold leading-none tracking-tight whitespace-nowrap tabular-nums">
                    {m.value.split(" ")[0]}
                    {m.value.includes(" ") && <span className="ml-1 text-sm leading-none font-semibold tracking-normal text-muted-foreground">{m.value.slice(m.value.indexOf(" ") + 1)}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          )}
        </Card>

        {hasResults && <SessionResults assignment={assignment} history={history} hideStats showMissingFeedback={isCoachView} />}

        {stageTimes.length > 0 && (
          <Card className="px-5 py-1.5">
            <h2 className="sr-only">{ta.stages}</h2>
            <ul className="divide-y divide-border/60">
              {stageTimes.map((s, i) => {
                const stage = assignment.workout.stages[s.stageIndex];
                return (
                  <li key={i} className="flex items-center justify-between gap-3 py-3 text-[15px]">
                    <span>{t.workoutMeta.stages[stage.type] ?? stage.type}</span>
                    <span className="font-semibold tabular-nums">
                      {s.time != null ? formatTimeShort(s.time) : s.reps ? `${s.reps.length}× ${ta.reps}` : "—"}
                    </span>
                  </li>
                );
              })}
            </ul>
          </Card>
        )}

        {assignment.workout.notes && (
          <Card className="px-5 py-4">
            <h2 className="mb-1 text-[13px] text-muted-foreground">{ta.notes}</h2>
            <p className="text-[15px] whitespace-pre-wrap">{assignment.workout.notes}</p>
          </Card>
        )}
      </div>

      <ResponsiveConfirm
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={ta.remove}
        description={ta.removeConfirm}
        confirmLabel={ta.removeAction}
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
      {!isStrength && (
        <EditActivitySheet
          open={editOpen}
          onOpenChange={setEditOpen}
          assignmentId={assignment.id}
          workoutType={type}
          initial={data}
        />
      )}
    </Layout>
  );
};

// AdminLayout with the same props shape as AthletePortalLayout
const CoachLayout = ({ children }: { children: React.ReactNode; showHeader?: boolean }) => (
  <AdminLayout>
    <div className="max-w-2xl mx-auto w-full">{children}</div>
  </AdminLayout>
);

export default ActivityDetail;

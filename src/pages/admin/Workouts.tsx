import { GlassRow } from "@/components/glass/GlassRow";
import { Badge } from "@/components/ui/badge";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { useToast } from "@/hooks/use-toast";
import { deleteAssignmentsByWorkout, deletePendingAssignmentsByWorkout, getAssignmentCountsForWorkout } from "@/services/workoutAssignmentsService";
import { archiveWorkout, deleteWorkout, getAllWorkouts } from "@/services/workoutsService";
import { getWorkoutEditPath } from "@/utils/workoutPaths";
import type { Workout } from "@/types/workout";
import { GrSwim, GrBike, GrRun } from "react-icons/gr";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Dumbbell, Edit, EllipsisVertical, Loader2, Plus, Search, Trash2, UserPlus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import { AdminEmptyState } from "../../components/admin/AdminEmptyState";
import { WorkoutTypeTabs } from "@/components/admin/WorkoutTypeTabs";
import { AdminPageHeader } from "../../components/admin/AdminPageHeader";
import { ListItemCard } from "../../components/shared/ListItemCard";
import { AssignWorkoutDialog } from "../../components/workout/AssignWorkoutDialog";
import { useLanguage } from "../../contexts/LanguageContext";
import { Input } from "@/components/ui/input";
import { ListSkeleton } from "@/components/feedback/skeletons";

const workoutTypeColors: Record<string, string> = {
  running: "#3b82f6",
  cycling: "#22c55e",
  swimming: "#06b6d4",
  strength: "#f59e0b",
};

function WorkoutIcon({ type }: { type: string }) {
  const cls = "h-5 w-5";
  if (type === "running") return <GrRun className={cls} />;
  if (type === "cycling") return <GrBike className={cls} />;
  if (type === "swimming") return <GrSwim className={cls} />;
  return <Dumbbell className={cls} />;
}

const AdminWorkouts = () => {
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [loading, setLoading] = useState(true);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [assignDialogOpen, setAssignDialogOpen] = useState(false);
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [confirmWorkout, setConfirmWorkout] = useState<Workout | null>(null);
  const [searchParams, setSearchParams] = useSearchParams();
  // Assignments of the workout being deleted, so the confirm says what happens to them
  const [deleteCounts, setDeleteCounts] = useState<{ completed: number; pending: number } | null>(null);

  useEffect(() => {
    setDeleteCounts(null);
    if (!confirmWorkout) return;
    getAssignmentCountsForWorkout(confirmWorkout.id)
      .then(setDeleteCounts)
      .catch(() => setDeleteCounts({ completed: 0, pending: 0 }));
  }, [confirmWorkout]);
  const [newWorkoutDrawerOpen, setNewWorkoutDrawerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState<"all" | "running" | "cycling" | "swimming" | "strength">("all");
  const filteredWorkouts = useMemo(() => {
    let list = activeTab === "all" ? workouts : workouts.filter((w) => w.type === activeTab);
    if (search.trim()) list = list.filter((w) => w.name.toLowerCase().includes(search.toLowerCase()));
    return list;
  }, [workouts, activeTab, search]);

  const tabCounts = useMemo(
    () => ({
      all: workouts.length,
      running: workouts.filter((w) => w.type === "running").length,
      cycling: workouts.filter((w) => w.type === "cycling").length,
      swimming: workouts.filter((w) => w.type === "swimming").length,
      strength: workouts.filter((w) => w.type === "strength").length,
    }),
    [workouts]
  );
  const { toast } = useToast();
  const navigate = useNavigate();
  const { t } = useLanguage();

  useEffect(() => {
    loadWorkouts();
  }, []);

  const loadWorkouts = async () => {
    try {
      const allWorkouts = await getAllWorkouts();
      setWorkouts(allWorkouts);
      // Just created a workout (?assign=<id>): open the assign dialog for it
      const assignId = searchParams.get("assign");
      const justCreated = assignId ? allWorkouts.find((w) => w.id === assignId) : undefined;
      if (justCreated) {
        setSelectedWorkout(justCreated);
        setAssignDialogOpen(true);
        setSearchParams((prev) => {
          const next = new URLSearchParams(prev);
          next.delete("assign");
          return next;
        }, { replace: true });
      }
    } catch (error) {
      console.error("Error loading workouts:", error);
      toast({
        title: t.common.error,
        description: t.admin.workouts.toast.loadError,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    setDeleting(id);
    try {
      const counts = deleteCounts ?? (await getAssignmentCountsForWorkout(id));
      if (counts.completed > 0) {
        // Athletes already did it: keep their sessions, just take it out of the library
        await deletePendingAssignmentsByWorkout(id);
        await archiveWorkout(id);
      } else {
        await deleteAssignmentsByWorkout(id);
        await deleteWorkout(id);
      }
      setWorkouts(workouts.filter((w) => w.id !== id));
      toast({
        title: t.admin.workouts.toast.deleted,
        description:
          counts.completed > 0
            ? t.admin.workouts.toast.archivedDescription.replace("{{completed}}", String(counts.completed))
            : t.admin.workouts.toast.deletedDescription,
      });
    } catch (error) {
      console.error("Error deleting workout:", error);
      toast({
        title: t.common.error,
        description: t.admin.workouts.toast.deleteError,
        variant: "destructive",
      });
    } finally {
      setDeleting(null);
    }
  };

  const handleAssignClick = (workout: Workout) => {
    setSelectedWorkout(workout);
    setAssignDialogOpen(true);
  };

  return (
    <AdminLayout>
      <div className="p-4 md:p-5 pb-24 md:pb-5">
        <AdminPageHeader
          title={t.admin.workouts.title}
          action={{ label: t.admin.workouts.newWorkout, onClick: () => setNewWorkoutDrawerOpen(true) }}
          toolbar={
            <>
              <WorkoutTypeTabs
                label={t.admin.workouts.title}
                value={activeTab}
                onChange={setActiveTab}
                counts={tabCounts}
                allLabel={t.common.all}
                typeLabel={(type) => t.workoutMeta.types[type]}
              />
              <div className="relative w-full min-w-40 md:flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder={t.admin.workouts.searchPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 h-9 text-base md:text-sm rounded-full"
                />
              </div>
            </>
          }
        />

        <div>

          {loading ? (
            <ListSkeleton />
          ) : filteredWorkouts.length === 0 ? (
            <AdminEmptyState
              icon={Dumbbell}
              title={t.admin.workouts.empty.title}
              description={t.admin.workouts.empty.description}
            />
          ) : (
            <div className="grid gap-2 md:grid-cols-2 2xl:grid-cols-3">
              {filteredWorkouts.map((workout) => {
                const color = workoutTypeColors[workout.type] ?? "#8b5cf6";
                const stagesLabel = workout.type === "strength"
                  ? t.admin.workouts.exercisesCount.replace("{{count}}", String(workout.exercises?.length || 0))
                  : t.admin.workouts.stagesCount.replace("{{count}}", String(workout.stages.length));
                return (
                  <ListItemCard
                    key={workout.id}
                    to={getWorkoutEditPath(workout)}
                    icon={<WorkoutIcon type={workout.type} />}
                    iconStyle={{ backgroundColor: `${color}1a`, color }}
                    title={workout.name}
                    subtitle={stagesLabel}
                    right={
                      <Badge
                        variant="outline"
                        className="hidden border-transparent text-xs font-normal sm:inline-flex"
                        style={{ backgroundColor: `${color}18`, color }}
                      >
                        {t.workoutMeta.types[workout.type] ?? workout.type}
                      </Badge>
                    }
                    actions={
                      <ActionMenu
                        title={workout.name}
                        items={[
                          { icon: UserPlus, label: t.admin.workouts.assignToAthletes, onClick: () => handleAssignClick(workout) },
                          { icon: Edit, label: t.common.edit, onClick: () => navigate(getWorkoutEditPath(workout)) },
                          { icon: Trash2, label: t.common.delete, destructive: true, onClick: () => setConfirmWorkout(workout) },
                        ]}
                      >
                        <Button variant="ghost" size="sm" className="h-8 w-8 p-0 shrink-0" aria-label={t.common.actions}>
                          {deleting === workout.id
                            ? <Loader2 className="h-4 w-4 animate-spin" />
                            : <EllipsisVertical className="h-4 w-4" />}
                        </Button>
                      </ActionMenu>
                    }
                  />
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* New Workout type picker */}
      <ResponsiveModal
        open={newWorkoutDrawerOpen}
        onOpenChange={setNewWorkoutDrawerOpen}
        title={t.admin.workouts.newWorkout}
        size="sm"
      >
        <div className="space-y-2">
          {[
            { label: t.admin.workouts.runningWorkout,  icon: GrRun,    hex: workoutTypeColors.running,  to: "/admin/workouts/new?type=running",  type: "running" },
            { label: t.admin.workouts.cyclingWorkout,  icon: GrBike,   hex: workoutTypeColors.cycling,  to: "/admin/workouts/new?type=cycling",  type: "cycling" },
            { label: t.admin.workouts.swimmingWorkout, icon: GrSwim,   hex: workoutTypeColors.swimming, to: "/admin/workouts/new?type=swimming", type: "swimming" },
            { label: t.admin.workouts.strengthWorkout, icon: Dumbbell, hex: workoutTypeColors.strength, to: "/admin/workouts/strength/new",      type: "strength" },
          ].map(({ label, icon: Icon, hex, to, type }) => {
            const count = workouts.filter((w) => w.type === type).length;
            return (
              <GlassRow key={to} onClick={() => { navigate(to); setNewWorkoutDrawerOpen(false); }}>
                <div className="p-2.5 rounded-xl shrink-0" style={{ backgroundColor: `${hex}1a`, color: hex }}>
                  <Icon className="h-5 w-5" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm">{label}</p>
                  <p className="text-xs text-muted-foreground">{count === 1 ? t.common.workoutCountOne : t.common.workoutCountOther.replace("{{count}}", String(count))}</p>
                </div>
              </GlassRow>
            );
          })}
        </div>
      </ResponsiveModal>

      <AssignWorkoutDialog
        workout={selectedWorkout}
        open={assignDialogOpen}
        onOpenChange={setAssignDialogOpen}
      />

      <ResponsiveConfirm
        open={!!confirmWorkout}
        onOpenChange={(open) => { if (!open) setConfirmWorkout(null); }}
        title={t.admin.workouts.delete.title}
        description={
          !deleteCounts
            ? t.admin.workouts.delete.description.replace("{{name}}", confirmWorkout?.name || "")
            : deleteCounts.completed > 0
              ? t.admin.workouts.delete.descriptionArchive
                  .replace("{{name}}", confirmWorkout?.name || "")
                  .replace("{{pending}}", String(deleteCounts.pending))
                  .replace("{{completed}}", String(deleteCounts.completed))
              : deleteCounts.pending > 0
                ? t.admin.workouts.delete.descriptionPending
                    .replace("{{name}}", confirmWorkout?.name || "")
                    .replace("{{pending}}", String(deleteCounts.pending))
                : t.admin.workouts.delete.description.replace("{{name}}", confirmWorkout?.name || "")
        }
        confirmLabel={t.common.delete}
        destructive
        loading={deleting === confirmWorkout?.id || (!!confirmWorkout && !deleteCounts)}
        onConfirm={() => {
          if (confirmWorkout) {
            handleDelete(confirmWorkout.id).then(() => setConfirmWorkout(null));
          }
        }}
      />
    </AdminLayout>
  );
};

export default AdminWorkouts;

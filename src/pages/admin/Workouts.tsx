import { BikeIcon, RunIcon, StrengthIcon, SwimIcon } from "@/components/icons/sport-icons";
import { GlassRow } from "@/components/glass/GlassRow";
import { WorkoutLibrarySection } from "@/components/admin/WorkoutLibrarySection";
import { GlassTabs } from "@/components/liquid-glass";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { useToast } from "@/hooks/use-toast";
import { deleteAssignmentsByWorkout, deletePendingAssignmentsByWorkout, getAssignmentCountsForWorkout } from "@/services/workoutAssignmentsService";
import { archiveWorkout, deleteWorkout, getAllWorkouts } from "@/services/workoutsService";
import { libraryItems, librarySections, matchesSearch } from "@/utils/workoutLibrary";
import { libraryLabels } from "@/utils/workoutLabels";
import type { Workout } from "@/types/workout";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Dumbbell, Search } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import { AdminEmptyState } from "../../components/admin/AdminEmptyState";
import { WorkoutTypeTabs } from "@/components/admin/WorkoutTypeTabs";
import { AdminPageHeader } from "../../components/admin/AdminPageHeader";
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
  const [view, setView] = useState<"grouped" | "newest">("grouped");
  const { t, language } = useLanguage();
  const items = useMemo(() => {
    return libraryItems(workouts, libraryLabels(t), language === "pt" ? "pt-BR" : "en");
  }, [workouts, t, language]);
  const shown = useMemo(
    () => items.filter((i) => (activeTab === "all" || i.workout.type === activeTab) && matchesSearch(i, search)),
    [items, activeTab, search]
  );
  const sections = useMemo(() => librarySections(shown), [shown]);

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

  const rowActions = { deletingId: deleting, onAssign: handleAssignClick, onDelete: setConfirmWorkout };

  const orderSwitch = (
    <GlassTabs<"grouped" | "newest">
      size="sm"
      aria-label={t.admin.workouts.view.label}
      value={view}
      onValueChange={setView}
      className="shrink-0"
      options={[
        { value: "grouped" as const, label: t.admin.workouts.view.grouped },
        { value: "newest" as const, label: t.admin.workouts.view.newest },
      ]}
    />
  );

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
          ) : shown.length === 0 ? (
            <AdminEmptyState
              icon={Dumbbell}
              title={workouts.length ? t.admin.workouts.noResults.title : t.admin.workouts.empty.title}
              description={workouts.length ? t.admin.workouts.noResults.description : t.admin.workouts.empty.description}
            />
          ) : view === "newest" ? (
            <WorkoutLibrarySection items={shown} aside={orderSwitch} {...rowActions} />
          ) : (
            <div className="space-y-5">
              {sections.map((s, i) => (
                <WorkoutLibrarySection key={s.key} type={s.type} kind={s.kind} items={s.items} aside={i === 0 && orderSwitch} {...rowActions} />
              ))}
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
            { label: t.admin.workouts.runningWorkout,  icon: RunIcon,    hex: workoutTypeColors.running,  to: "/admin/workouts/new?type=running",  type: "running" },
            { label: t.admin.workouts.cyclingWorkout,  icon: BikeIcon,   hex: workoutTypeColors.cycling,  to: "/admin/workouts/new?type=cycling",  type: "cycling" },
            { label: t.admin.workouts.swimmingWorkout, icon: SwimIcon,   hex: workoutTypeColors.swimming, to: "/admin/workouts/new?type=swimming", type: "swimming" },
            { label: t.admin.workouts.strengthWorkout, icon: StrengthIcon, hex: workoutTypeColors.strength, to: "/admin/workouts/strength/new",      type: "strength" },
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

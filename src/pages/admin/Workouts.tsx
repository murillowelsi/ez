import { fill } from "@/lib/plural";
import { BikeIcon, RunIcon, StrengthIcon, SwimIcon } from "@/components/icons/sport-icons";
import { GlassRow } from "@/components/glass/GlassRow";
import { WorkoutLibrarySection } from "@/components/admin/WorkoutLibrarySection";
import { ActionMenu } from "@/components/ui/action-menu";
import { Button } from "@/components/ui/button";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { useToast } from "@/hooks/use-toast";
import { deleteAssignmentsByWorkout, deletePendingAssignmentsByWorkout, getAssignmentCountsForWorkout } from "@/services/workoutAssignmentsService";
import { archiveWorkout, deleteWorkout, getAllWorkouts } from "@/services/workoutsService";
import { libraryItems, librarySections, matchesSearch } from "@/utils/workoutLibrary";
import { libraryLabels } from "@/utils/workoutLabels";
import type { Workout, WorkoutType } from "@/types/workout";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Check, Clock, Dumbbell, Layers, Search } from "lucide-react";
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

// Back from the editor, the coach finds the sport they left
let lastSport: WorkoutType = "running";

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
  const [activeTab, setActiveTab] = useState<WorkoutType>(lastSport);
  // One sport at a time; a search looks through all of them
  const searching = search.trim() !== "";
  const openSport = (type: WorkoutType) => {
    lastSport = type;
    setActiveTab(type);
  };
  const [view, setView] = useState<"grouped" | "newest">("grouped");
  const { t, language } = useLanguage();
  const items = useMemo(() => {
    return libraryItems(workouts, libraryLabels(t), language === "pt" ? "pt-BR" : "en");
  }, [workouts, t, language]);
  const shown = useMemo(
    () => items.filter((i) => (searching || i.workout.type === activeTab) && matchesSearch(i, search)),
    [items, activeTab, search, searching]
  );
  const sections = useMemo(() => librarySections(shown), [shown]);

  const tabCounts = useMemo(
    () => ({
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
        openSport(justCreated.type);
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
            ? t.admin.workouts.toast.archivedDescription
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

  const orders = [
    { value: "grouped" as const, label: t.admin.workouts.view.grouped, icon: Layers },
    { value: "newest" as const, label: t.admin.workouts.view.newest, icon: Clock },
  ];
  const OrderIcon = view === "grouped" ? Layers : Clock;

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
                value={searching ? null : activeTab}
                onChange={(type) => {
                  if (type !== "all") openSport(type);
                  setSearch("");
                }}
                counts={tabCounts}
                typeLabel={(type) => t.workoutMeta.types[type]}
              />
              <div className="flex w-full min-w-40 items-center gap-2 md:flex-1">
              <div className="relative min-w-0 flex-1">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground pointer-events-none" />
                <Input
                  placeholder={t.admin.workouts.searchPlaceholder}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-8 h-9 text-base md:text-sm rounded-full"
                />
              </div>
              <ActionMenu
                title={t.admin.workouts.view.label}
                items={orders.map((o) => ({ icon: o.value === view ? Check : o.icon, label: o.label, onClick: () => setView(o.value) }))}
              >
                <Button variant="ghost" size="sm" className="h-9 w-9 shrink-0 p-0" aria-label={t.admin.workouts.view.label}>
                  <OrderIcon className="h-4 w-4" />
                </Button>
              </ActionMenu>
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
              title={searching ? t.admin.workouts.noResults.title : t.admin.workouts.empty.title}
              description={searching ? t.admin.workouts.noResults.description : t.admin.workouts.empty.description}
            />
          ) : view === "newest" ? (
            <WorkoutLibrarySection items={shown} showSport={searching} rows={searching ? undefined : 6} {...rowActions} />
          ) : (
            <div className="space-y-5">
              {sections.map((s) => (
                <WorkoutLibrarySection key={s.key} type={s.type} kind={s.kind} items={s.items} showSport={searching || s.kind === "strength"} rows={searching ? undefined : 3} {...rowActions} />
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
              ? t.admin.workouts.delete.descriptionArchive.replace("{{name}}", confirmWorkout?.name || "")
              : deleteCounts.pending > 0
                ? fill(t.admin.workouts.delete.descriptionPending, { name: confirmWorkout?.name || "", pending: deleteCounts.pending })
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

import { GlassRow } from "@/components/glass/GlassRow";
import { BackButton } from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { getAllWorkouts } from "@/services/workoutsService";
import type { Workout, WorkoutType } from "@/types/workout";
import { modalityColors } from "@/utils/modalityColors";
import { workoutLabels } from "@/utils/workoutLabels";
import { enUS, ptBR } from "date-fns/locale";
import { GrBike, GrRun, GrSwim } from "react-icons/gr";
import { ChevronRight, Dumbbell, Plus, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { WorkoutTypeTabs } from "@/components/admin/WorkoutTypeTabs";
import { AssignmentForm } from "./AssignmentForm";
import { formatDate } from "@/lib/dates";
import { ListSkeleton } from "@/components/feedback/skeletons";
import { SportIcon } from "@/components/icons/sport-icons";

const NEW_WORKOUT_TYPES: WorkoutType[] = ["running", "cycling", "swimming", "strength"];

const typeIcons: Record<WorkoutType, React.ElementType> = {
  running: GrRun,
  cycling: GrBike,
  swimming: GrSwim,
  strength: Dumbbell,
};

const typeOrder: WorkoutType[] = ["running", "cycling", "swimming", "strength"];

interface CalendarAssignDialogProps {
  selectedDate: Date | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
  preSelectedWorkoutId?: string | null;
  onClearPreSelectedWorkout?: () => void;
  /** Assigning from an athlete's page: that athlete comes pre-ticked */
  preSelectedAthleteId?: string;
}

/**
 * Calendar / dashboard / athlete-page entry point: pick a workout (filter +
 * search, like the exercise library), then who and when.
 */
export const CalendarAssignDialog = ({
  selectedDate,
  open,
  onOpenChange,
  onSuccess,
  preSelectedWorkoutId,
  onClearPreSelectedWorkout,
  preSelectedAthleteId,
}: CalendarAssignDialogProps) => {
  const { t, language } = useLanguage();
  const ta = t.admin.assign;
  const L = workoutLabels(t);
  const { toast } = useToast();
  const navigate = useNavigate();
  const locale = language === "pt" ? ptBR : enUS;

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selectedType, setSelectedType] = useState<WorkoutType | "all">("all");
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [loadingData, setLoadingData] = useState(false);

  // Inline callbacks from parents change every render; keep them out of the effect deps
  const clearPreSelectedRef = useRef(onClearPreSelectedWorkout);
  clearPreSelectedRef.current = onClearPreSelectedWorkout;

  useEffect(() => {
    if (!open) return;
    setSelectedType("all");
    setSelectedWorkout(null);
    setSearchQuery("");
    setLoadingData(true);
    getAllWorkouts()
      .then((list) => {
        setWorkouts(list);
        // Coming back after creating a workout: jump straight to who/when
        if (preSelectedWorkoutId) {
          const found = list.find((w) => w.id === preSelectedWorkoutId);
          if (found) setSelectedWorkout(found);
          clearPreSelectedRef.current?.();
        }
      })
      .catch(() => toast({ title: t.common.error, description: ta.loadError, variant: "destructive" }))
      .finally(() => setLoadingData(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, preSelectedWorkoutId]);

  const query = searchQuery.trim().toLowerCase();
  const filteredWorkouts = workouts.filter(
    (w) => (selectedType === "all" || w.type === selectedType) && w.name.toLowerCase().includes(query)
  );

  // "All" has no modality: ask for one instead of defaulting to running
  const [choosingType, setChoosingType] = useState(false);
  useEffect(() => {
    if (!open) setChoosingType(false);
  }, [open]);

  const handleCreateNewWorkout = (chosen?: WorkoutType) => {
    const type = chosen ?? (selectedType === "all" ? null : selectedType);
    if (!type) {
      setChoosingType(true);
      return;
    }
    if (selectedDate) {
      sessionStorage.setItem("calendarAssignState", JSON.stringify({ date: selectedDate.toISOString(), type }));
    }
    onOpenChange(false);
    const params = new URLSearchParams({ fromCalendar: "true" });
    if (type === "strength") {
      navigate(`/admin/workouts/strength/new?${params.toString()}`);
    } else {
      params.set("type", type);
      navigate(`/admin/workouts/new?${params.toString()}`);
    }
  };

  const workoutMeta = (w: Workout) =>
    w.type === "strength"
      ? ta.exercisesCount.replace("{{n}}", String(w.exercises?.length || 0))
      : ta.stagesCount.replace("{{n}}", String(w.stages.length));

  const WorkoutIcon = ({ type, size = "md" }: { type: WorkoutType; size?: "md" | "sm" }) => {
    const Icon = typeIcons[type];
    const hex = modalityColors[type];
    return (
      <div
        className={cn("shrink-0 rounded-xl flex items-center justify-center", size === "md" ? "h-10 w-10" : "h-9 w-9")}
        style={{ backgroundColor: `${hex}1a`, color: hex }}
      >
        <Icon className="h-4 w-4" />
      </div>
    );
  };

  const description = selectedDate
    ? ta.schedulingFor.replace(
        "{{date}}",
        formatDate(selectedDate, "weekdayLong", language)
      )
    : undefined;

  // One drawer for both steps, so switching steps doesn't re-open it
  const picking = !selectedWorkout;
  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={picking ? ta.title : ta.stepTargets}
      description={description}
      className={picking ? "sm:w-[560px]" : "sm:w-[min(56rem,calc(100%-2rem))]"}
      bodyClassName={picking ? "flex-1 flex flex-col overflow-hidden" : undefined}
      fullHeight={picking}
      footer={
        picking ? (
          choosingType ? (
            <div className="w-full space-y-2" role="group" aria-label={ta.createNew}>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {NEW_WORKOUT_TYPES.map((type) => (
                  <Button key={type} variant="outline" className="h-11 rounded-full" onClick={() => handleCreateNewWorkout(type)}>
                    <SportIcon type={type} className="mr-2 h-4 w-4" aria-hidden />
                    {t.workoutMeta.types[type]}
                  </Button>
                ))}
              </div>
              <Button variant="ghost" className="h-10 w-full rounded-full" onClick={() => setChoosingType(false)}>
                {t.common.cancel}
              </Button>
            </div>
          ) : (
            <Button variant="outline" className="w-full rounded-full h-11" onClick={() => handleCreateNewWorkout()}>
              <Plus className="h-4 w-4 mr-2" />
              {ta.createNew}
            </Button>
          )
        ) : undefined
      }
    >
      {selectedWorkout ? (
        <div className="space-y-3">
          {/* Back and the chosen workout share one line */}
          <div className="flex items-center gap-2">
            <BackButton onClick={() => setSelectedWorkout(null)} label={ta.stepWorkout} />
            <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl border bg-card p-2">
              <WorkoutIcon type={selectedWorkout.type} size="sm" />
              <div className="min-w-0">
                <p className="font-semibold text-sm truncate">{selectedWorkout.name}</p>
                <p className="text-xs text-muted-foreground">
                  {workoutMeta(selectedWorkout)} · {L.type(selectedWorkout.type)}
                </p>
              </div>
            </div>
          </div>
          <AssignmentForm
            workout={selectedWorkout}
            initialDates={selectedDate ? [selectedDate] : []}
            preSelectedAthleteIds={preSelectedAthleteId ? [preSelectedAthleteId] : undefined}
            onCancel={() => onOpenChange(false)}
            onBack={() => setSelectedWorkout(null)}
            onDone={(result) => {
              if (result.created > 0) {
                onOpenChange(false);
                onSuccess?.();
              }
            }}
          />
        </div>
      ) : (
        <>
      <div className="px-4 pb-3 space-y-3 shrink-0">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder={ta.searchWorkouts}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 pr-9 h-10 rounded-full"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              aria-label={ta.clearAll}
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        {/* Modality filter — same as the workouts list */}
        <WorkoutTypeTabs
          label={ta.title}
          value={selectedType}
          onChange={setSelectedType}
          counts={{
            all: workouts.length,
            ...(Object.fromEntries(typeOrder.map((type) => [type, workouts.filter((w) => w.type === type).length])) as Record<WorkoutType, number>),
          }}
          allLabel={ta.allTypes}
          typeLabel={L.type}
        />
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-4 pb-4">
        {loadingData && workouts.length === 0 ? (
          <ListSkeleton rows={5} />
        ) : filteredWorkouts.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-12">{ta.noWorkouts}</p>
        ) : (
          <div className="space-y-2">
            {filteredWorkouts.map((workout) => (
              <GlassRow key={workout.id} onClick={() => setSelectedWorkout(workout)} className="p-3">
                <WorkoutIcon type={workout.type} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{workout.name}</p>
                  <p className="text-xs text-muted-foreground truncate">
                    {workoutMeta(workout)} · {L.type(workout.type)}
                  </p>
                </div>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted-foreground" />
              </GlassRow>
            ))}
          </div>
        )}
      </div>
        </>
      )}
    </ResponsiveModal>
  );
};

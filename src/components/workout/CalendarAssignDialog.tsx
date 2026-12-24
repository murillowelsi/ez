import { fill } from "@/lib/plural";
import { BikeIcon, RunIcon, SportIcon, StrengthIcon, SwimIcon } from "@/components/icons/sport-icons";
import { CloseButton } from "@/components/CloseButton";
import { GlassRow } from "@/components/glass/GlassRow";
import { BackButton } from "@/components/BackButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ModalActions } from "@/components/ui/modal-actions";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import { createWorkout, getAllWorkouts, getWorkoutById } from "@/services/workoutsService";
import type { Workout, WorkoutType } from "@/types/workout";
import { modalityColors } from "@/utils/modalityColors";
import { autoName, copyStages, findSameWorkout, isComplete, quickStages } from "@/utils/quickWorkout";
import { libraryItems, libraryTitle, matchesSearch, type LibraryItem } from "@/utils/workoutLibrary";
import { libraryLabels, workoutLabels } from "@/utils/workoutLabels";
import { ChevronRight, Library, Plus, Search, SlidersHorizontal } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { WorkoutTypeTabs } from "@/components/admin/WorkoutTypeTabs";
import { GlassTabs } from "@/components/liquid-glass";
import { useAuth } from "@/contexts/AuthContext";
import { AssignmentForm } from "./AssignmentForm";
import { QuickWorkoutForm, type QuickDraft } from "./QuickWorkoutForm";
import { formatDate } from "@/lib/dates";
import { ListSkeleton } from "@/components/feedback/skeletons";

const NEW_WORKOUT_TYPES: WorkoutType[] = ["running", "cycling", "swimming", "strength"];

const typeIcons: Record<WorkoutType, React.ElementType> = {
  running: RunIcon,
  cycling: BikeIcon,
  swimming: SwimIcon,
  strength: StrengthIcon,
};

const typeOrder: WorkoutType[] = ["running", "cycling", "swimming", "strength"];

const newDraft = (): QuickDraft => ({
  shape: "steady",
  type: "running",
  name: "",
  notes: "",
  stages: quickStages("running", "steady"),
  oneOff: true,
});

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
 * Calendar / dashboard / athlete-page entry point: make a quick workout or pick
 * one from the library (its numbers can be adjusted), then who and when.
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
  const tq = t.admin.quick;
  const { user } = useAuth();
  const numberLocale = language === "pt" ? "pt-BR" : "en";

  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [selectedType, setSelectedType] = useState<WorkoutType | "all">("all");
  const [selectedWorkout, setSelectedWorkout] = useState<Workout | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [source, setSource] = useState<"quick" | "library">("quick");
  const [draft, setDraft] = useState<QuickDraft>(newDraft);
  // The draft is ready: next is who and when
  const [draftReady, setDraftReady] = useState(false);
  // Saved while assigning; kept so a retry after an error doesn't save it twice
  const createdRef = useRef<{ draft: QuickDraft; id: string } | null>(null);
  const [loadingData, setLoadingData] = useState(false);

  // Inline callbacks from parents change every render; keep them out of the effect deps
  const clearPreSelectedRef = useRef(onClearPreSelectedWorkout);
  clearPreSelectedRef.current = onClearPreSelectedWorkout;

  useEffect(() => {
    if (!open) return;
    setSelectedType("all");
    setSelectedWorkout(null);
    setSearchQuery("");
    setSource("quick");
    setDraft(newDraft());
    setDraftReady(false);
    setLoadingData(true);
    getAllWorkouts()
      .then(async (list) => {
        setWorkouts(list);
        // Coming back after creating a workout: jump straight to who/when
        if (preSelectedWorkoutId) {
          // A one-off made in the full editor is not in the library
          const found = list.find((w) => w.id === preSelectedWorkoutId) ?? (await getWorkoutById(preSelectedWorkoutId));
          if (found) setSelectedWorkout(found);
          clearPreSelectedRef.current?.();
        }
      })
      .catch(() => toast({ title: t.common.error, description: ta.loadError, variant: "destructive" }))
      .finally(() => setLoadingData(false));
    // Only on opening: clearing the pre-selected id must not start the window over
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const items = useMemo(() => libraryItems(workouts, libraryLabels(t), numberLocale), [workouts, t, numberLocale]);
  const shown = items.filter((i) => (selectedType === "all" || i.workout.type === selectedType) && matchesSearch(i, searchQuery));

  const suggestedName = autoName(draft.type, draft.stages, libraryLabels(t), numberLocale);
  const draftName = draft.name.trim() || suggestedName;

  /** Same workout, other numbers, for these athletes only */
  const adjust = (workout: Workout) => {
    setDraft({
      shape: "steady",
      type: workout.type,
      // "6 km Z2" would be wrong at 8 km: a name with numbers is written again from the stages
      name: /\d/.test(workout.name) ? "" : workout.name,
      notes: workout.notes ?? "",
      stages: copyStages(workout.stages),
      oneOff: true,
      basedOn: workout,
    });
    setSelectedWorkout(null);
    setDraftReady(false);
    setSource("quick");
  };

  const continueWithDraft = () => {
    const original = draft.basedOn;
    // Nothing was changed after all: assign the original instead of a copy
    if (original && findSameWorkout([original], { ...draft, name: "" }) && (draft.notes ?? "") === (original.notes ?? "")) {
      setSelectedWorkout(original);
    } else {
      setDraftReady(true);
    }
  };

  const saveDraft = async () => {
    if (createdRef.current?.draft === draft) return createdRef.current.id;
    const { type, stages, notes, oneOff } = draft;
    const id = await createWorkout({ name: draftName, type, stages, notes, oneOff }, user?.uid ?? "");
    createdRef.current = { draft, id };
    return id;
  };

  // "All" has no modality: ask for one instead of defaulting to running
  const [choosingType, setChoosingType] = useState(false);
  useEffect(() => {
    if (!open) setChoosingType(false);
  }, [open]);

  const handleCreateNewWorkout = (chosen?: WorkoutType, quick?: QuickDraft) => {
    const type = quick?.type ?? chosen ?? (selectedType === "all" ? null : selectedType);
    if (!type) {
      setChoosingType(true);
      return;
    }
    sessionStorage.setItem("calendarAssignState", JSON.stringify({ date: (selectedDate ?? new Date()).toISOString(), type }));
    onOpenChange(false);
    const params = new URLSearchParams({ fromCalendar: "true" });
    if (quick) {
      // The full editor goes on from the numbers already typed
      if (quick.oneOff) params.set("oneOff", "true");
      const { name, stages, notes } = quick;
      sessionStorage.setItem("quickWorkoutDraft", JSON.stringify({ name, type, stages, notes }));
    }
    if (type === "strength") {
      navigate(`/admin/workouts/strength/new?${params.toString()}`);
    } else {
      params.set("type", type);
      navigate(`/admin/workouts/new?${params.toString()}`);
    }
  };

  const itemMeta = (i: LibraryItem) => {
    // Named by its content: the sport is all that is left to say
    if (i.summary === i.title) return L.type(i.workout.type);
    const total = i.workout.type === "strength" ? fill(ta.exercisesCount, { n: i.workout.exercises?.length || 0 }) : i.total;
    return [total, i.summary].filter((x, n, all) => x && all.indexOf(x) === n).join(" · ") || L.type(i.workout.type);
  };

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

  // One drawer for every step, so moving between them doesn't re-open it
  const picking = !selectedWorkout && !draftReady;
  const adjusting = picking && !!draft.basedOn;
  const inLibrary = picking && source === "library";
  const inQuick = picking && !inLibrary;
  const chosen: Workout | null =
    selectedWorkout ??
    (draftReady ? { ...draft, name: draftName, id: "draft", authorId: "", createdAt: new Date(), updatedAt: new Date() } : null);
  const chosenItem = chosen ? libraryItems([chosen], libraryLabels(t), numberLocale)[0] : null;
  const goBack = () => {
    // Back to where the workout came from
    if (selectedWorkout && !draft.basedOn) setSource("library");
    setSelectedWorkout(null);
    setDraftReady(false);
  };

  // Every step starts at its top, wherever the last one was scrolled to
  const topRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    topRef.current?.scrollIntoView({ block: "end" });
  }, [picking, adjusting]);

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={adjusting ? tq.adjustTitle : picking ? ta.title : ta.stepTargets}
      description={adjusting && draft.basedOn ? tq.adjustHint.replace("{{name}}", libraryTitle(draft.basedOn, "")) : description}
      size={picking ? "lg" : "xl"}
      bodyClassName={inLibrary ? "flex-1 flex flex-col overflow-hidden" : undefined}
      fullHeight={inLibrary}
      footer={
        inQuick ? (
          draft.type === "strength" ? undefined : (
            <ModalActions>
              {adjusting && (
                <Button variant="outline" onClick={() => { setSelectedWorkout(draft.basedOn ?? null); setDraft(newDraft()); }}>
                  {t.common.cancel}
                </Button>
              )}
              <Button disabled={!isComplete(draft.stages)} onClick={continueWithDraft}>{tq.continue}</Button>
            </ModalActions>
          )
        ) : picking ? (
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
      <div ref={topRef} aria-hidden />
      {picking && !adjusting && (
        <div className={cn("pb-3", inLibrary && "shrink-0 px-4")}>
          <GlassTabs<"quick" | "library">
            size="lg"
            aria-label={tq.tabsLabel}
            value={source}
            onValueChange={setSource}
            className="!flex w-full [&>[role=radio]]:flex-1"
            options={[
              { value: "quick", label: <span className="flex items-center gap-2"><Plus className="h-4 w-4" aria-hidden />{tq.tabQuick}</span> },
              { value: "library", label: <span className="flex items-center gap-2"><Library className="h-4 w-4" aria-hidden />{tq.tabLibrary}</span> },
            ]}
          />
        </div>
      )}
      {chosen && chosenItem ? (
        <div className="space-y-3">
          {/* Back and the chosen workout share one line */}
          <div className="flex items-center gap-2">
            <BackButton onClick={goBack} label={ta.stepWorkout} />
            <div className="flex min-w-0 flex-1 items-center gap-3 rounded-2xl bg-foreground/5 p-2">
              <WorkoutIcon type={chosen.type} size="sm" />
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-sm truncate">{chosenItem.title}</p>
                <p className="truncate text-xs text-muted-foreground">{itemMeta(chosenItem)}</p>
              </div>
              {selectedWorkout && selectedWorkout.type !== "strength" && selectedWorkout.stages.length > 0 && (
                <Button variant="outline" size="sm" className="shrink-0" onClick={() => adjust(selectedWorkout)}>
                  <SlidersHorizontal className="mr-1.5 h-4 w-4" />
                  {tq.adjust}
                </Button>
              )}
            </div>
          </div>
          <AssignmentForm
            workoutId={selectedWorkout ? selectedWorkout.id : saveDraft}
            initialDates={selectedDate ? [selectedDate] : []}
            preSelectedAthleteIds={preSelectedAthleteId ? [preSelectedAthleteId] : undefined}
            onDone={(result) => {
              if (result.created > 0) {
                onOpenChange(false);
                onSuccess?.();
              }
            }}
          />
        </div>
      ) : inQuick ? (
        <QuickWorkoutForm
          draft={draft}
          onChange={setDraft}
          suggestedName={suggestedName}
          library={workouts}
          onUseExisting={setSelectedWorkout}
          onFullEditor={() => handleCreateNewWorkout(undefined, draft)}
        />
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
            <CloseButton size="xs" onClick={() => setSearchQuery("")} aria-label={ta.clearAll} className="!absolute right-2 top-1/2 -translate-y-1/2" />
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
        ) : shown.length === 0 ? (
          <p className="text-center text-sm text-muted-foreground py-12">{ta.noWorkouts}</p>
        ) : (
          <div className="space-y-2">
            {shown.map((item) => (
              <GlassRow key={item.workout.id} onClick={() => setSelectedWorkout(item.workout)} className="p-3">
                <WorkoutIcon type={item.workout.type} />
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-sm truncate">{item.title}</p>
                  <p className="text-xs text-muted-foreground truncate">{itemMeta(item)}</p>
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

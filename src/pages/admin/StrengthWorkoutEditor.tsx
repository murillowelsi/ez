import {
  DndContext,
  DragEndEvent,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { WorkoutLoadError } from "@/components/admin/WorkoutLoadError";
import { GlassFab } from "@/components/glass/GlassFab";
import { Button } from "@/components/ui/button";
import { ActionMenu } from "@/components/ui/action-menu";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { GlassButton, GlassTabs } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { useIsMobile } from "@/hooks/use-mobile";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Textarea } from "@/components/ui/textarea";
import { ToastAction } from "@/components/ui/toast";
import ExerciseCatalogBrowser from "@/components/workout/ExerciseCatalogBrowser";
import MyLibraryBrowser from "@/components/workout/MyLibraryBrowser";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { formatRest } from "@/lib/formatRest";
import { cn } from "@/lib/utils";
import { getAllExercises } from "@/services/exercisesService";
import { findLibraryTwin } from "@/services/libraryTwin";
import { createWorkout, getWorkoutById, updateWorkout } from "@/services/workoutsService";
import type { Exercise, MuscleGroup, WorkoutExercise } from "@/types/exercise";
import { generateExerciseId, muscleGroupLabels, getYouTubeThumbnail, getYouTubeVideoId } from "@/types/exercise";
import {
  ArrowDown,
  ArrowUp,
  Copy,
  Dumbbell,
  GripVertical,
  Minus,
  MoreVertical,
  Plus,
  StickyNote,
  Trash2,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { MuscleIcon } from "@/components/workout/MuscleIcon";
import { WorkoutPreview } from "@/components/workout/WorkoutPreview";
import { BackButton } from "@/components/BackButton";
import type { Workout } from "@/types/workout";
import { EditorActions, EditorTabs, LeaveConfirm, SaveState, TwinConfirm } from "@/components/workout/EditorChrome";
import { useUnsavedChangesGuard } from "@/hooks/useUnsavedChangesGuard";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import AdminLayout from "../../components/AdminLayout";
import { useAuth } from "../../contexts/AuthContext";
import { FormSkeleton } from "@/components/feedback/skeletons";

type T = ReturnType<typeof useLanguage>["t"];

const REST_PRESETS = [30, 45, 60, 90, 120, 180];

const thumbnailOf = (item: WorkoutExercise, exercise?: Exercise) => {
  const gif = exercise?.gifUrl || item.exerciseGifUrl;
  if (gif) return gif;
  const video = exercise?.videoUrl || item.exerciseVideoUrl;
  const videoId = video ? getYouTubeVideoId(video) : null;
  return videoId ? getYouTubeThumbnail(videoId) : null;
};

/** What gets saved — used both for saving and for the unsaved-changes check */
const snapshot = (name: string, notes: string, items: WorkoutExercise[]) =>
  JSON.stringify({
    name: name.trim(),
    notes: notes.trim(),
    items: items.map(({ exercise: _exercise, ...rest }) => rest),
  });

// ── One exercise: everything about it is edited right on the card ────────────

const CELL =
  "h-10 w-full min-w-0 rounded-full bg-foreground/[0.08] text-center text-base font-semibold tabular-nums outline-hidden transition-colors placeholder:font-normal placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring md:text-sm";

/** Sets, reps, load and rest; the list's heading uses the same columns */
const COLUMNS = "grid-cols-[1.5fr_1fr_1fr_1fr] gap-2";

const Field = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="min-w-0">
    <p className="mb-1 truncate text-center text-[11px] text-muted-foreground @2xl:hidden">{label}</p>
    {children}
  </div>
);

/** Rest: the usual times one tap away, or any number of seconds */
const RestField = ({ value, onChange, t }: { value: number; onChange: (seconds: number) => void; t: T }) => {
  const te = t.workout.editor;
  const [open, setOpen] = useState(false);
  const preset = REST_PRESETS.includes(value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger className={CELL} aria-label={`${te.rest}: ${formatRest(value)}`}>
        {formatRest(value)}
      </PopoverTrigger>
      <PopoverContent align="end" className="w-64 space-y-3">
        <div className="grid grid-cols-3 gap-2">
          {REST_PRESETS.map((s) => (
            <GlassButton
              key={s}
              size="sm"
              material={s === value ? "tinted" : "clear"}
              className={cn("!h-10 w-full tabular-nums", s === value && "bg-primary text-primary-foreground")}
              aria-pressed={s === value}
              onClick={() => {
                onChange(s);
                setOpen(false);
              }}
            >
              {formatRest(s)}
            </GlassButton>
          ))}
        </div>
        <input
          inputMode="numeric"
          className={CELL}
          aria-label={te.restCustom}
          placeholder={te.restCustom}
          defaultValue={preset ? "" : value}
          onChange={(e) => {
            const v = e.target.value.replace(/\D/g, "");
            e.target.value = v;
            if (v) onChange(Math.min(3600, parseInt(v, 10)));
          }}
          onKeyDown={(e) => e.key === "Enter" && setOpen(false)}
        />
      </PopoverContent>
    </Popover>
  );
};

const ExerciseCard = ({
  item,
  index,
  total,
  exercise,
  onChange,
  onMove,
  onDuplicate,
  onRemove,
  t,
}: {
  item: WorkoutExercise;
  index: number;
  total: number;
  exercise?: Exercise;
  onChange: (updates: Partial<WorkoutExercise>) => void;
  onMove: (delta: -1 | 1) => void;
  onDuplicate: () => void;
  onRemove: () => void;
  t: T;
}) => {
  const te = t.workout.editor;
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: item.id });
  const [noteOpen, setNoteOpen] = useState(!!item.notes?.trim());
  const name = exercise?.name || item.exerciseName || "—";
  const thumb = thumbnailOf(item, exercise);
  const muscles = (exercise?.muscleGroups ?? item.exerciseMuscleGroups ?? []) as MuscleGroup[];
  const kilos = /^\d+([.,]\d+)?$/.test(item.weight?.trim() ?? "");

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      className={cn(
        "flex flex-wrap items-center gap-3 rounded-2xl border bg-card p-3 @2xl:py-2",
        isDragging && "relative z-10 shadow-xl ring-2 ring-primary/40"
      )}
    >
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <button
          type="button"
          aria-label={`${te.dragHint}: ${name}`}
          className="-ml-1 flex h-11 shrink-0 cursor-grab touch-none items-center gap-1 text-muted-foreground hover:text-foreground active:cursor-grabbing"
          {...attributes}
          {...listeners}
        >
          <GripVertical className="h-4 w-4 opacity-60" />
          <span className="w-4 text-center text-xs font-semibold tabular-nums">{index + 1}</span>
        </button>
        <div className="grid h-11 w-11 shrink-0 place-items-center overflow-hidden rounded-full bg-sport-strength/10">
          {thumb ? (
            <img src={thumb} alt="" className="h-full w-full object-cover" loading="lazy" />
          ) : (
            <MuscleIcon muscles={muscles.slice(0, 2)} className="h-8 w-8" />
          )}
        </div>
        <div className="min-w-0 flex-1 pl-1">
          <p className="truncate text-sm font-semibold first-letter:uppercase">{name}</p>
          <p className="truncate text-xs text-muted-foreground">
            {muscles.slice(0, 2).map((m) => t.workout.muscleGroups[m] || muscleGroupLabels[m]).join(" · ")}
          </p>
        </div>
      </div>

      <div className="@2xl:order-last">
        <ActionMenu
          title={name}
          items={[
            { icon: StickyNote, label: te.addNote, onClick: () => setNoteOpen(true), hidden: noteOpen },
            { icon: Copy, label: te.duplicate, onClick: onDuplicate },
            { icon: ArrowUp, label: te.moveUp, onClick: () => onMove(-1), hidden: index === 0 },
            { icon: ArrowDown, label: te.moveDown, onClick: () => onMove(1), hidden: index === total - 1 },
            { icon: Trash2, label: te.remove, destructive: true, onClick: onRemove },
          ]}
        >
          <Button variant="ghost" size="icon" className="h-9 w-9" aria-label={`${t.common.actions}: ${name}`}>
            <MoreVertical className="h-4 w-4" />
          </Button>
        </ActionMenu>
      </div>

      <div className={cn("grid basis-full @2xl:basis-[25rem]", COLUMNS)}>
        <Field label={te.sets}>
          <div className={cn(CELL, "flex items-center justify-between")} role="group" aria-label={te.sets}>
            <button type="button" className="grid h-full w-9 place-items-center rounded-full disabled:opacity-30" aria-label={`${te.sets} −1`}
              disabled={item.sets <= 1} onClick={() => onChange({ sets: item.sets - 1 })}>
              <Minus className="h-4 w-4" />
            </button>
            <span aria-live="polite">{item.sets}</span>
            <button type="button" className="grid h-full w-9 place-items-center rounded-full disabled:opacity-30" aria-label={`${te.sets} +1`}
              disabled={item.sets >= 20} onClick={() => onChange({ sets: item.sets + 1 })}>
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </Field>
        <Field label={te.repsShort}>
          <input className={cn(CELL, "px-2")} aria-label={te.reps} title={te.repsHint} placeholder="10" value={item.reps ?? ""} onChange={(e) => onChange({ reps: e.target.value })} />
        </Field>
        <Field label={kilos ? `${te.loadShort} (kg)` : te.loadShort}>
          <input className={cn(CELL, "px-2")} aria-label={te.load} title={te.loadHint} placeholder="–" value={item.weight ?? ""} onChange={(e) => onChange({ weight: e.target.value })} />
        </Field>
        <Field label={te.rest}>
          <RestField value={item.restSeconds} onChange={(restSeconds) => onChange({ restSeconds })} t={t} />
        </Field>
      </div>

      {noteOpen && (
        <input
          className={cn(CELL, "basis-full px-4 text-left font-normal @2xl:order-last")}
          aria-label={te.cue}
          placeholder={`${te.cue} (${te.cuePlaceholder})`}
          autoFocus={!item.notes}
          value={item.notes ?? ""}
          onChange={(e) => onChange({ notes: e.target.value })}
          onBlur={() => !item.notes?.trim() && setNoteOpen(false)}
        />
      )}
    </div>
  );
};

/** The workout, and the library beside it */
const SPLIT = "grid grid-cols-[minmax(0,1fr)_minmax(20rem,25rem)]";

const WIDE = "(min-width: 900px)";

/** Room for the library beside the workout */
const useWide = () => {
  const [wide, setWide] = useState(() => window.matchMedia(WIDE).matches);
  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const update = () => setWide(query.matches);
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
};

// ── Page ────────────────────────────────────────────────────────────────────

const StrengthWorkoutEditor = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const { t } = useLanguage();
  const te = t.workout.editor;
  const [searchParams] = useSearchParams();
  const isEditing = !!id;

  const [loading, setLoading] = useState(true);
  // Editing and the workout couldn't be loaded — never show a saveable empty form
  const [loadFailed, setLoadFailed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [twin, setTwin] = useState<Workout | null>(null);
  const [name, setName] = useState("");
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<WorkoutExercise[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryTab, setLibraryTab] = useState<"library" | "browse">("library");
  // What the side column shows on wide screens
  const [side, setSide] = useState<"library" | "browse" | "preview">("library");
  const isMobile = useIsMobile();
  const split = useWide();
  const nameRef = useRef<HTMLInputElement>(null);
  const listEnd = useRef<HTMLDivElement>(null);
  const justAdded = useRef(false);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const savedSnapshot = useRef(snapshot("", "", []));

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 150, tolerance: 6 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates })
  );

  const loadData = async () => {
    setLoading(true);
    setLoadFailed(false);
    try {
      const loadedExercises = await getAllExercises();
      setExercises(loadedExercises);
      if (id) {
        const workout = await getWorkoutById(id);
        if (!workout) {
          setLoadFailed(true);
        } else {
          const loadedItems = (workout.exercises || []).map((we) => ({
            ...we,
            exercise: loadedExercises.find((e) => e.id === we.exerciseId),
          }));
          setName(workout.name);
          setNotes(workout.notes || "");
          setItems(loadedItems);
          savedSnapshot.current = snapshot(workout.name, workout.notes || "", loadedItems);
        }
      }
    } catch (error) {
      console.error("Error loading data:", error);
      if (id) setLoadFailed(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const dirty = !loading && !loadFailed && snapshot(name, notes, items) !== savedSnapshot.current;

  // Tab close, in-app links and the back button all ask first (WE-2)
  const guard = useUnsavedChangesGuard(dirty);
  const previewForm = useMemo(
    () => ({ name, type: "strength" as const, stages: [], exercises: items, notes }),
    [name, items, notes]
  );

  // Bring an exercise that was just added into view (not the ones that came with the workout)
  useEffect(() => {
    if (!justAdded.current) return;
    justAdded.current = false;
    const list = listEnd.current?.parentElement;
    list?.scrollTo({ top: list.scrollHeight, behavior: "smooth" });
  }, [items.length]);

  const exerciseById = useMemo(() => new Map(exercises.map((e) => [e.id, e])), [exercises]);

  // Badges in the library drawer: times each exercise is already in the workout
  const { addedCounts, addedDbCounts } = useMemo(() => {
    const byId: Record<string, number> = {};
    const byDbId: Record<string, number> = {};
    for (const item of items) {
      byId[item.exerciseId] = (byId[item.exerciseId] ?? 0) + 1;
      const dbId = exerciseById.get(item.exerciseId)?.exerciseDbId;
      if (dbId) byDbId[dbId] = (byDbId[dbId] ?? 0) + 1;
    }
    return { addedCounts: byId, addedDbCounts: byDbId };
  }, [items, exerciseById]);

  const totalSets = items.reduce((sum, i) => sum + i.sets, 0);
  // Rough session length: ~45s per set of work plus the prescribed rest
  const estimatedMin = Math.round(items.reduce((sum, i) => sum + i.sets * (45 + i.restSeconds), 0) / 60);

  const addExercise = (exercise: Exercise) => {
    justAdded.current = true;
    setExercises((prev) => (prev.some((e) => e.id === exercise.id) ? prev : [...prev, exercise]));
    setItems((prev) => [
      ...prev,
      {
        id: generateExerciseId(),
        exerciseId: exercise.id,
        exercise,
        sets: 3,
        reps: "10",
        restSeconds: 60,
        order: prev.length,
        // Denormalized for offline access
        exerciseName: exercise.name,
        exerciseGifUrl: exercise.gifUrl,
        exerciseImageUrls: exercise.imageUrls,
        exerciseVideoUrl: exercise.videoUrl,
        exerciseThumbnailUrl: exercise.thumbnailUrl,
        exerciseMuscleGroups: exercise.muscleGroups,
        exerciseInstructions: exercise.instructions,
      },
    ]);
  };

  const updateItem = (itemId: string, updates: Partial<WorkoutExercise>) =>
    setItems((prev) => prev.map((i) => (i.id === itemId ? { ...i, ...updates } : i)));

  const moveItem = (itemId: string, delta: -1 | 1) =>
    setItems((prev) => {
      const from = prev.findIndex((i) => i.id === itemId);
      const to = from + delta;
      return to < 0 || to >= prev.length ? prev : arrayMove(prev, from, to);
    });

  const duplicateItem = (itemId: string) =>
    setItems((prev) => {
      const index = prev.findIndex((i) => i.id === itemId);
      const copy = { ...prev[index], id: generateExerciseId() };
      return [...prev.slice(0, index + 1), copy, ...prev.slice(index + 1)];
    });

  const removeItem = (itemId: string) => {
    const index = items.findIndex((i) => i.id === itemId);
    const removed = items[index];
    if (!removed) return;
    setItems((prev) => prev.filter((i) => i.id !== itemId));
    const label = exerciseById.get(removed.exerciseId)?.name || removed.exerciseName || "";
    toast({
      title: te.removed.replace("{{name}}", label),
      action: (
        <ToastAction
          altText={te.undo}
          onClick={() =>
            setItems((prev) => (prev.some((i) => i.id === removed.id) ? prev : [...prev.slice(0, index), removed, ...prev.slice(index)]))
          }
        >
          {te.undo}
        </ToastAction>
      ),
    });
  };

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setItems((prev) =>
      arrayMove(
        prev,
        prev.findIndex((i) => i.id === active.id),
        prev.findIndex((i) => i.id === over.id)
      )
    );
  };

  const handleSave = async ({ evenIfRepeated = false } = {}) => {
    setTwin(null);
    if (!user || loadFailed || saving) return;
    if (!name.trim()) {
      toast({ title: te.needName, variant: "destructive" });
      nameRef.current?.focus();
      return;
    }
    if (items.length === 0) {
      toast({ title: te.needExercise, variant: "destructive" });
      return;
    }

    setSaving(true);
    try {
      const workoutData = {
        name: name.trim(),
        type: "strength" as const,
        stages: [],
        // Order follows the list; the populated exercise object isn't stored
        exercises: items.map(({ exercise: _exercise, ...rest }, order) => ({ ...rest, order })),
        notes: notes.trim(),
      };

      if (isEditing && id) {
        await updateWorkout(id, workoutData);
        savedSnapshot.current = snapshot(name, notes, items);
        toast({ title: t.workout.toast.workoutUpdated });
      } else {
        const oneOff = searchParams.get("oneOff") === "true";
        const repeated = evenIfRepeated || oneOff ? undefined : await findLibraryTwin(workoutData);
        if (repeated) {
          setTwin(repeated);
          return;
        }
        const newWorkoutId = await createWorkout({ ...workoutData, oneOff }, user.uid);
        savedSnapshot.current = snapshot(name, notes, items);
        toast({ title: t.workout.toast.workoutCreated });
        // Back to the calendar with the new workout; else keep editing it (Assign in the bar)
        navigate(
          searchParams.get("fromCalendar") === "true"
            ? `/admin/calendar?newWorkoutId=${newWorkoutId}`
            : `/admin/workouts/strength/${newWorkoutId}/edit`,
          { replace: searchParams.get("fromCalendar") !== "true" }
        );
      }
    } catch (error) {
      console.error("Error saving workout:", error);
      toast({ title: t.workout.common.error, description: t.workout.toast.failedToSaveWorkout, variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const leave = () => navigate("/admin/workouts");
  const openTwin = () => {
    if (!twin) return;
    savedSnapshot.current = snapshot(name, notes, items);
    navigate(
      searchParams.get("fromCalendar") === "true" ? `/admin/calendar?newWorkoutId=${twin.id}` : `/admin/workouts/strength/${twin.id}/edit`,
      { replace: true }
    );
    setTwin(null);
  };

  if (loading) {
    return (
      <AdminLayout>
        <FormSkeleton className="p-4 md:p-8 max-w-3xl" fields={3} />
      </AdminLayout>
    );
  }

  if (loadFailed) {
    return (
      <AdminLayout>
        <WorkoutLoadError onRetry={loadData} onBack={leave} />
      </AdminLayout>
    );
  }

  const openLibrary = () => setLibraryOpen(true);

  const saveState = { dirty: dirty || !isEditing, isNew: !isEditing };
  const nameField = (
    <GlassInput
      ref={nameRef}
      size="lg"
      clearable={false}
      className="w-full min-w-0 md:w-auto md:flex-1"
      inputClassName="font-semibold"
      value={name}
      onChange={(e) => setName(e.target.value)}
      placeholder={te.workoutNamePlaceholder}
      aria-label={te.workoutName}
      end={isMobile ? undefined : <SaveState {...saveState} />}
    />
  );

  // The library is always at hand on wide screens; on phones it opens as a sheet
  const libraryTabs = [
    { value: "library", label: t.workout.library.myLibrary },
    { value: "browse", label: t.workout.library.catalog },
  ] as const;
  const browser =
    libraryTab === "browse" ? (
      <ExerciseCatalogBrowser onExerciseImported={addExercise} addedCounts={addedDbCounts} />
    ) : (
      <MyLibraryBrowser onExerciseSelected={addExercise} addedCounts={addedCounts} />
    );
  const wideTabs = "!flex w-full [&>:not(canvas):not(svg)]:flex-1";

  return (
    <AdminLayout fullHeight>
      <div className="flex h-full min-h-0 flex-col gap-3 p-4 pb-0 md:p-5 md:pb-0">
        {/* Wide screens: the same two columns as below, so every edge lines up */}
        <div className={cn("shrink-0", split ? SPLIT : "flex items-center gap-3")}>
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <BackButton onClick={() => guard.leave("/admin/workouts")} label={t.admin.nav.workouts} className="!h-12 w-12 shrink-0" />
            {isMobile ? <SaveState {...saveState} /> : nameField}
          </div>
          <div className={cn("flex items-center gap-2", split && "pl-4")}>
            <EditorActions
              dirty={saveState.dirty}
              saving={saving}
              onAssign={isEditing && id ? () => navigate(`/admin/workouts?assign=${id}`) : undefined}
              onSave={() => handleSave()}
              buttonClassName={cn("!h-12 max-sm:min-w-12", split && "flex-1")}
            />
          </div>
        </div>
        {isMobile && nameField}
        {!split && <EditorTabs tab={tab} onTab={setTab} />}

        <div className={cn("min-h-0 flex-1", split && SPLIT)}>
          {(split || tab === "edit") && (
            <div className="@container h-full min-h-0 space-y-3 overflow-y-auto pb-40 md:pb-5">
              <Textarea
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                aria-label={te.instructionsForAthlete}
                placeholder={te.instructionsForAthlete}
                rows={1}
                className="field-sizing-content min-h-12 resize-none !border-foreground/20 !bg-foreground/[0.13] focus-visible:ring-inset focus-visible:ring-offset-0"
              />

              {items.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-14 text-center">
                  <span className="mb-4 grid h-14 w-14 place-items-center rounded-full bg-sport-strength/10">
                    <Dumbbell className="h-6 w-6 text-sport-strength" />
                  </span>
                  <h2 className="text-lg font-bold">{te.emptyTitle}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{split ? te.emptyHintSide : te.emptyHint}</p>
                  {!split && (
                    <GlassButton material="tinted" className="mt-5 !h-11 bg-primary text-primary-foreground" icon={<Plus />} iconPosition="start" onClick={openLibrary}>
                      {te.addExercises}
                    </GlassButton>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex items-end gap-3 px-3 text-xs text-muted-foreground">
                    <p className="min-w-0 flex-1 tabular-nums">
                      {te.summary
                        .replace("{{n}}", String(items.length))
                        .replace("{{sets}}", String(totalSets))
                        .replace("{{min}}", String(estimatedMin))}
                    </p>
                    <div aria-hidden className={cn("hidden basis-[25rem] text-center @2xl:grid", COLUMNS)}>
                      {[te.sets, te.repsShort, `${te.loadShort} (kg)`, te.rest].map((label) => (
                        <span key={label}>{label}</span>
                      ))}
                    </div>
                    <span className="hidden w-9 @2xl:block" />
                  </div>
                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext items={items.map((i) => i.id)} strategy={verticalListSortingStrategy}>
                      <div className="space-y-2">
                        {items.map((item, index) => (
                          <ExerciseCard
                            key={item.id}
                            item={item}
                            index={index}
                            total={items.length}
                            exercise={exerciseById.get(item.exerciseId) ?? item.exercise}
                            onChange={(updates) => updateItem(item.id, updates)}
                            onMove={(delta) => moveItem(item.id, delta)}
                            onDuplicate={() => duplicateItem(item.id)}
                            onRemove={() => removeItem(item.id)}
                            t={t}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                  {!split && !isMobile && (
                    <GlassButton className="!h-11 w-full" icon={<Plus />} iconPosition="start" onClick={openLibrary}>
                      {te.addExercises}
                    </GlassButton>
                  )}
                  <div ref={listEnd} />
                </>
              )}
            </div>
          )}

          {!split && tab === "preview" && (
            <div className="h-full overflow-y-auto pb-40 md:pb-5">
              <WorkoutPreview form={previewForm} />
            </div>
          )}

          {split && (
            <aside className="-mr-4 flex min-h-0 flex-col" aria-label={te.addExercises}>
              <div className="shrink-0 px-4 pb-3">
                <GlassTabs
                  size="lg"
                  aria-label={te.addExercises}
                  value={side}
                  onValueChange={(next) => {
                    setSide(next);
                    if (next !== "preview") setLibraryTab(next);
                  }}
                  options={[...libraryTabs, { value: "preview", label: t.admin.workoutEditor.tabPreview }]}
                  className={wideTabs}
                />
              </div>
              <div className="min-h-0 flex-1">
                {side === "preview" ? (
                  <div className="h-full overflow-y-auto px-4 pb-5">
                    <WorkoutPreview form={previewForm} />
                  </div>
                ) : (
                  browser
                )}
              </div>
            </aside>
          )}
        </div>

        {items.length > 0 && tab === "edit" && <GlassFab label={te.addExercises} onClick={openLibrary} hideFrom="md" />}

        {/* Library sheet: add as many as needed, badges show what's already in */}
        <ResponsiveModal
          open={libraryOpen && !split}
          onOpenChange={setLibraryOpen}
          title={te.addExercises}
          description={te.libraryCount.replace("{{n}}", String(items.length))}
          bodyClassName="flex-1 flex flex-col overflow-hidden"
          fullHeight
          footer={
            <GlassButton material="tinted" className="!h-11 w-full bg-primary text-primary-foreground" onClick={() => setLibraryOpen(false)}>
              {te.done}
            </GlassButton>
          }
        >
          <div className="shrink-0 px-4 pb-3">
            <GlassTabs<"library" | "browse"> size="lg" aria-label={te.addExercises} value={libraryTab} onValueChange={setLibraryTab} options={libraryTabs} className={wideTabs} />
          </div>
          <div className="min-h-0 flex-1">{browser}</div>
        </ResponsiveModal>

        <TwinConfirm twin={twin} onCancel={() => setTwin(null)} onUse={openTwin} onCreate={() => handleSave({ evenIfRepeated: true })} />
        <LeaveConfirm open={guard.confirmOpen} onLeave={guard.confirmLeave} onStay={guard.cancelLeave} />
      </div>
    </AdminLayout>
  );
};

export default StrengthWorkoutEditor;

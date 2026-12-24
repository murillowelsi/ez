import { ModalActions } from "@/components/ui/modal-actions";
import { CloseButton } from "@/components/CloseButton";
import { Badge } from "@/components/ui/badge";
import { ANIMATION_BACKDROP, ExerciseAnimation } from "./ExerciseAnimation";
import { ExerciseFrames } from "./ExerciseFrames";
import { exerciseInstructions, exerciseSearchNames, exerciseTitle, openRepsFor, openRepsStill } from "@/data/openReps";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { GlassButton } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";

import {
  createExercise,
  deleteExercise,
  getAllExercises,
  updateExercise,
} from "@/services/exercisesService";
import type { Exercise, MuscleGroup, EquipmentType } from "@/types/exercise";
import {
  muscleGroupLabels,
  equipmentTypeLabels,
  getYouTubeVideoId,
  getYouTubeThumbnail,
} from "@/types/exercise";
import { Dumbbell, Edit, Library, Loader2, Plus, Save, Search, Trash2, Youtube } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { AddExerciseButton } from "./AddExerciseButton";
import { MuscleIcon } from "./MuscleIcon";
import { useLanguage } from "@/contexts/LanguageContext";
import { ListSkeleton } from "@/components/feedback/skeletons";

interface MyLibraryBrowserProps {
  onExerciseSelected: (exercise: Exercise) => void;
  /** How many times each exercise (by id) is already in the workout */
  addedCounts?: Record<string, number>;
}

// Exercise card for library
const LibraryExerciseCard = ({
  exercise,
  onPreview,
  onAdd,
  count,
  translations,
}: {
  exercise: Exercise;
  onPreview: () => void;
  onAdd: () => void;
  count: number;
  translations: ReturnType<typeof useLanguage>["t"];
}) => {
  const animation = openRepsFor({ ...exercise, exerciseId: exercise.id });
  const thumbnailUrl = animation ? openRepsStill(animation) : exercise.gifUrl ||
    (exercise.videoUrl ? getYouTubeThumbnail(getYouTubeVideoId(exercise.videoUrl) || "") : null);

  return (
    <div
      className="flex items-center gap-3 p-3 rounded-2xl border bg-card hover:border-primary/50 transition-colors cursor-pointer"
      onClick={onPreview}
    >
      <div className={cn("w-11 h-11 rounded-full overflow-hidden shrink-0 flex items-center justify-center relative", animation ? ANIMATION_BACKDROP : "bg-sport-strength/10")}>
        {thumbnailUrl ? (
          <img src={thumbnailUrl} alt={exercise.name} className="w-full h-full object-cover" loading="lazy" />
        ) : (
          <MuscleIcon muscles={exercise.muscleGroups.slice(0, 2)} className="h-8 w-8" />
        )}
        {exercise.videoUrl && !animation && (
          <div className="absolute bottom-0.5 right-0.5">
            <Youtube className="h-3 w-3 text-red-500" />
          </div>
        )}
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-medium text-sm capitalize truncate">{exerciseTitle(exercise)}</p>
        <p className="truncate text-xs text-muted-foreground">
          {exercise.muscleGroups.slice(0, 2).map((mg) => translations.workout.muscleGroups[mg] || muscleGroupLabels[mg]).join(" · ")}
        </p>
      </div>
      <AddExerciseButton count={count} onClick={onAdd} label={translations.workout.library.addToWorkout} />
    </div>
  );
};

// Exercise preview dialog
const ExercisePreviewDialog = ({
  exercise,
  open,
  onOpenChange,
  onAdd,
  onEdit,
  onDelete,
  translations,
}: {
  exercise: Exercise | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onAdd: () => void;
  onEdit: () => void;
  onDelete: () => void;
  translations: ReturnType<typeof useLanguage>["t"];
}) => {
  const { language } = useLanguage();
  if (!exercise) return null;

  const videoId = exercise.videoUrl ? getYouTubeVideoId(exercise.videoUrl) : null;
  const animation = openRepsFor({ ...exercise, exerciseId: exercise.id });
  const instructions = exerciseInstructions(animation, language, exercise.instructions, exercise);

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={exerciseTitle(exercise, language)}
      description={exercise.isCustom ? translations.workout.library.customExercise : translations.workout.library.fromExerciseLibrary}
      size="lg"
    >
        <div className="grid md:grid-cols-2 gap-6">
          {/* Video/Image */}
          <div className={cn("bg-muted rounded-lg overflow-hidden", animation ? "aspect-square mx-auto max-w-xs" : "aspect-video")}>
            {animation ? (
              <ExerciseAnimation id={animation} alt={exercise.name} className="w-full h-full" />
            ) : videoId ? (
              <iframe
                src={`https://www.youtube-nocookie.com/embed/${videoId}`}
                className="w-full h-full"
                allowFullScreen
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              />
            ) : (exercise.imageUrls?.length ?? 0) > 1 ? (
              <ExerciseFrames images={exercise.imageUrls!} alt={exercise.name} className="w-full h-full" />
            ) : exercise.gifUrl ? (
              <img
                src={exercise.gifUrl}
                alt={exercise.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center">
                <Dumbbell className="h-12 w-12 text-muted-foreground" />
              </div>
            )}
          </div>

          {/* Details */}
          <div className="space-y-4">
            {exercise.description && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  {translations.workout.exerciseForm.description}
                </p>
                <p className="text-sm">{exercise.description}</p>
              </div>
            )}

            <div>
              <p className="text-sm font-medium text-muted-foreground mb-2">
                {translations.workout.exerciseForm.muscleGroups}
              </p>
              <div className="flex flex-wrap gap-1">
                {exercise.muscleGroups.map((mg) => (
                  <Badge key={mg} variant="default">
                    {translations.workout.muscleGroups[mg] || muscleGroupLabels[mg]}
                  </Badge>
                ))}
              </div>
            </div>

            {exercise.equipment.length > 0 && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  {translations.workout.exerciseForm.equipment}
                </p>
                <div className="flex flex-wrap gap-1">
                  {exercise.equipment.map((eq) => (
                    <Badge key={eq} variant="outline">
                      {translations.workout.equipmentTypes[eq] || equipmentTypeLabels[eq]}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            {instructions && (
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-2">
                  {translations.workout.exerciseForm.instructions}
                </p>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">
                  {instructions}
                </p>
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2 mt-4">
          <Button onClick={onAdd} className="w-full">
            <Plus className="h-4 w-4 mr-2" />
            {translations.workout.library.addToWorkout}
          </Button>
          <div className="flex gap-2">
            <Button variant="outline" className="flex-1" onClick={onEdit}>
              <Edit className="h-4 w-4 mr-2" />
              {translations.workout.common.edit}
            </Button>
            <Button variant="outline" className="flex-1 text-destructive hover:text-destructive" onClick={onDelete}>
              <Trash2 className="h-4 w-4 mr-2" />
              {translations.workout.common.delete}
            </Button>
          </div>
        </div>
    </ResponsiveModal>
  );
};

// Exercise form dialog (create or edit)
const ExerciseFormDialog = ({
  open,
  onOpenChange,
  onSaved,
  exerciseToEdit,
  translations,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSaved: (exercise: Exercise) => void;
  exerciseToEdit?: Exercise | null;
  translations: ReturnType<typeof useLanguage>["t"];
}) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [instructions, setInstructions] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState<MuscleGroup | "">("");
  const [muscleGroups, setMuscleGroups] = useState<MuscleGroup[]>([]);
  const [selectedEquipment, setSelectedEquipment] = useState<EquipmentType | "">("");
  const [equipment, setEquipment] = useState<EquipmentType[]>([]);

  const isEditing = !!exerciseToEdit;

  // Populate form when editing
  useEffect(() => {
    if (exerciseToEdit) {
      setName(exerciseToEdit.name);
      setDescription(exerciseToEdit.description || "");
      setInstructions(exerciseToEdit.instructions || "");
      setVideoUrl(exerciseToEdit.videoUrl || "");
      setMuscleGroups(exerciseToEdit.muscleGroups);
      setEquipment(exerciseToEdit.equipment);
    } else {
      resetForm();
    }
  }, [exerciseToEdit, open]);

  const resetForm = () => {
    setName("");
    setDescription("");
    setInstructions("");
    setVideoUrl("");
    setMuscleGroups([]);
    setEquipment([]);
    setSelectedMuscleGroup("");
    setSelectedEquipment("");
  };

  const handleAddMuscleGroup = () => {
    if (selectedMuscleGroup && !muscleGroups.includes(selectedMuscleGroup)) {
      setMuscleGroups([...muscleGroups, selectedMuscleGroup]);
      setSelectedMuscleGroup("");
    }
  };

  const handleRemoveMuscleGroup = (mg: MuscleGroup) => {
    setMuscleGroups(muscleGroups.filter((m) => m !== mg));
  };

  const handleAddEquipment = () => {
    if (selectedEquipment && !equipment.includes(selectedEquipment)) {
      setEquipment([...equipment, selectedEquipment]);
      setSelectedEquipment("");
    }
  };

  const handleRemoveEquipment = (eq: EquipmentType) => {
    setEquipment(equipment.filter((e) => e !== eq));
  };

  const handleSave = async () => {
    if (!name.trim() || !user || muscleGroups.length === 0) return;

    setSaving(true);
    try {
      const videoId = videoUrl ? getYouTubeVideoId(videoUrl) : null;
      const thumbnailUrl = videoId ? getYouTubeThumbnail(videoId) : undefined;

      const exerciseData = {
        name: name.trim(),
        description: description.trim() || null,
        instructions: instructions.trim() || null,
        videoUrl: videoUrl.trim() || null,
        thumbnailUrl: thumbnailUrl || null,
        muscleGroups,
        equipment,
      };

      if (isEditing && exerciseToEdit) {
        await updateExercise(exerciseToEdit.id, exerciseData);

        const updatedExercise: Exercise = {
          ...exerciseToEdit,
          ...exerciseData,
          updatedAt: new Date(),
        };

        toast({ title: translations.workout.toast.exerciseUpdated });
        onSaved(updatedExercise);
      } else {
        const exerciseId = await createExercise(exerciseData, user.uid);

        const newExercise: Exercise = {
          id: exerciseId,
          ...exerciseData,
          isCustom: true,
          createdBy: user.uid,
          createdAt: new Date(),
          updatedAt: new Date(),
        };

        toast({ title: translations.workout.toast.exerciseCreated });
        onSaved(newExercise);
      }

      resetForm();
      onOpenChange(false);
    } catch (error) {
      console.error("Error saving exercise:", error);
      toast({
        title: translations.workout.common.error,
        description: isEditing ? translations.workout.toast.failedToUpdate : translations.workout.toast.failedToCreate,
        variant: "destructive",
      });
    } finally {
      setSaving(false);
    }
  };

  const formContent = (
    <>
      <div className="space-y-4">
        <div className="space-y-2">
          <Label>{translations.workout.exerciseForm.exerciseName} *</Label>
          <Input
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder={translations.workout.exerciseForm.exerciseNamePlaceholder}
          />
        </div>

        <div className="space-y-2">
          <Label>{translations.workout.exerciseForm.description}</Label>
          <Textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder={translations.workout.exerciseForm.descriptionPlaceholder}
            rows={2}
          />
        </div>

        <div className="space-y-2">
          <Label>{translations.workout.exerciseForm.instructions}</Label>
          <Textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder={translations.workout.exerciseForm.instructionsPlaceholder}
            rows={3}
          />
        </div>

        <div className="space-y-2">
          <Label className="flex items-center gap-2">
            <Youtube className="h-4 w-4 text-red-500" />
            {translations.workout.exerciseForm.youtubeUrl}
          </Label>
          <Input
            value={videoUrl}
            onChange={(e) => setVideoUrl(e.target.value)}
            placeholder={translations.workout.exerciseForm.youtubeUrlPlaceholder}
          />
          {videoUrl && getYouTubeVideoId(videoUrl) && (
            <div className="mt-2 aspect-video rounded overflow-hidden">
              <img
                src={getYouTubeThumbnail(getYouTubeVideoId(videoUrl)!)}
                alt={translations.workout.library.videoThumbnailAlt}
                className="w-full h-full object-cover"
              />
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>{translations.workout.exerciseForm.muscleGroups} *</Label>
          <div className="flex gap-2">
            <Select
              value={selectedMuscleGroup}
              onValueChange={(v) => setSelectedMuscleGroup(v as MuscleGroup)}
            >
              <SelectTrigger className="flex-1">
                <SelectValue placeholder={translations.workout.exerciseForm.selectMuscleGroup} />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(muscleGroupLabels).map(([value, label]) => (
                  <SelectItem
                    key={value}
                    value={value}
                    disabled={muscleGroups.includes(value as MuscleGroup)}
                  >
                    {translations.workout.muscleGroups[value as MuscleGroup] || label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              onClick={handleAddMuscleGroup}
              disabled={!selectedMuscleGroup}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          {muscleGroups.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {muscleGroups.map((mg) => (
                <Badge
                  key={mg}
                  variant="secondary"
                  className="gap-1.5 pr-1"
                >
                  {translations.workout.muscleGroups[mg] || muscleGroupLabels[mg]}
                  <CloseButton size="xs" aria-label={translations.common.remove} onClick={() => handleRemoveMuscleGroup(mg)} />
                </Badge>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-2">
          <Label>{translations.workout.exerciseForm.equipment}</Label>
          <div className="flex gap-2">
            <Select
              value={selectedEquipment}
              onValueChange={(v) => setSelectedEquipment(v as EquipmentType)}
            >
              <SelectTrigger className="flex-1">
                <SelectValue placeholder={translations.workout.exerciseForm.selectEquipment} />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(equipmentTypeLabels).map(([value, label]) => (
                  <SelectItem
                    key={value}
                    value={value}
                    disabled={equipment.includes(value as EquipmentType)}
                  >
                    {translations.workout.equipmentTypes[value as EquipmentType] || label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              variant="outline"
              onClick={handleAddEquipment}
              disabled={!selectedEquipment}
            >
              <Plus className="h-4 w-4" />
            </Button>
          </div>
          {equipment.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {equipment.map((eq) => (
                <Badge
                  key={eq}
                  variant="outline"
                  className="gap-1.5 pr-1"
                >
                  {translations.workout.equipmentTypes[eq] || equipmentTypeLabels[eq]}
                  <CloseButton size="xs" aria-label={translations.common.remove} onClick={() => handleRemoveEquipment(eq)} />
                </Badge>
              ))}
            </div>
          )}
        </div>
      </div>

    </>
  );

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={isEditing ? translations.workout.exerciseForm.editExercise : translations.workout.exerciseForm.createCustomExercise}
      description={isEditing ? translations.workout.exerciseForm.updateExerciseDetails : translations.workout.exerciseForm.addNewExercise}
      footer={
<ModalActions>
        <Button
          onClick={handleSave}
          disabled={!name.trim() || muscleGroups.length === 0 || saving}
        >
          {saving ? (
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
          ) : isEditing ? (
            <Save className="h-4 w-4 mr-2" />
          ) : (
            <Plus className="h-4 w-4 mr-2" />
          )}
          {isEditing ? translations.workout.exerciseForm.saveChanges : translations.workout.library.createExercise}
        </Button>
      </ModalActions>
      }
    >
      {formContent}
    </ResponsiveModal>
  );
};

// Delete confirmation dialog
const DeleteExerciseDialog = ({
  exercise,
  open,
  onOpenChange,
  onConfirm,
  translations,
}: {
  exercise: Exercise | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onConfirm: () => void;
  translations: ReturnType<typeof useLanguage>["t"];
}) => {
  const [deleting, setDeleting] = useState(false);
  const { toast } = useToast();

  const handleDelete = async () => {
    if (!exercise) return;

    setDeleting(true);
    try {
      await deleteExercise(exercise.id);
      toast({ title: translations.workout.toast.exerciseDeleted });
      onConfirm();
      onOpenChange(false);
    } catch (error) {
      console.error("Error deleting exercise:", error);
      toast({
        title: translations.workout.common.error,
        description: translations.workout.toast.failedToDelete,
        variant: "destructive",
      });
    } finally {
      setDeleting(false);
    }
  };

  if (!exercise) return null;

  return (
    <ResponsiveConfirm
      open={open}
      onOpenChange={onOpenChange}
      title={translations.workout.deleteDialog.deleteExercise}
      description={translations.workout.deleteDialog.confirmDelete.replace("{{name}}", exerciseTitle(exercise))}
      confirmLabel={translations.workout.common.delete}
      cancelLabel={translations.workout.common.cancel}
      destructive
      loading={deleting}
      onConfirm={handleDelete}
    />
  );
};

const MyLibraryBrowser = ({ onExerciseSelected, addedCounts = {} }: MyLibraryBrowserProps) => {
  const { t, language } = useLanguage();
  const { toast } = useToast();
  const [searchQuery, setSearchQuery] = useState("");
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [filteredExercises, setFilteredExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [previewExercise, setPreviewExercise] = useState<Exercise | null>(null);
  const [showFormDialog, setShowFormDialog] = useState(false);
  const [exerciseToEdit, setExerciseToEdit] = useState<Exercise | null>(null);
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [exerciseToDelete, setExerciseToDelete] = useState<Exercise | null>(null);

  const loadExercises = useCallback(async () => {
    setLoading(true);
    try {
      const allExercises = await getAllExercises();
      setExercises(allExercises);
      setFilteredExercises(allExercises);
    } catch (error) {
      console.error("Error loading exercises:", error);
      toast({
        title: t.workout.common.error,
        description: t.workout.toast.failedToLoad,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    loadExercises();
  }, [loadExercises]);

  // Filter exercises based on search, in the order of the names on screen
  useEffect(() => {
    const sorted = exercises
      .map((exercise) => ({ exercise, title: exerciseTitle(exercise, language).trim() }))
      .sort((a, b) => a.title.localeCompare(b.title, language))
      .map(({ exercise }) => exercise);
    if (!searchQuery.trim()) {
      setFilteredExercises(sorted);
      return;
    }

    const query = searchQuery.toLowerCase();
    const filtered = sorted.filter(
      (ex) =>
        exerciseSearchNames(ex).some((name) => name.toLowerCase().includes(query)) ||
        ex.muscleGroups.some((mg) =>
          muscleGroupLabels[mg].toLowerCase().includes(query)
        )
    );
    setFilteredExercises(filtered);
  }, [searchQuery, exercises, language]);

  const handleAddExercise = (exercise: Exercise) => {
    // The count badge on the row is the feedback; no toast per tap
    onExerciseSelected(exercise);
    if (previewExercise?.id === exercise.id) {
      setPreviewExercise(null);
    }
  };

  const handleOpenCreateDialog = () => {
    setExerciseToEdit(null);
    setShowFormDialog(true);
  };

  const handleOpenEditDialog = (exercise: Exercise) => {
    setExerciseToEdit(exercise);
    setShowFormDialog(true);
    setPreviewExercise(null);
  };

  const handleOpenDeleteDialog = (exercise: Exercise) => {
    setExerciseToDelete(exercise);
    setShowDeleteDialog(true);
    setPreviewExercise(null);
  };

  const handleExerciseSaved = (exercise: Exercise) => {
    if (exerciseToEdit) {
      // Update existing
      setExercises((prev) =>
        prev.map((e) => (e.id === exercise.id ? exercise : e))
      );
    } else {
      // Add new
      setExercises((prev) => [exercise, ...prev]);
    }
    setExerciseToEdit(null);
  };

  const handleExerciseDeleted = () => {
    if (exerciseToDelete) {
      setExercises((prev) => prev.filter((e) => e.id !== exerciseToDelete.id));
      setExerciseToDelete(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="px-4 pb-3 flex items-center gap-2">
        <GlassInput
          type="search"
          size="lg"
          className="min-w-0 flex-1"
          start={<Search />}
          clearLabel={t.admin.assign.clearAll}
          aria-label={t.workout.library.searchExercises}
          placeholder={t.workout.library.searchExercises}
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
        <GlassButton className="!h-12 shrink-0" icon={<Plus />} iconPosition="start" onClick={handleOpenCreateDialog}>
          {t.workout.common.new}
        </GlassButton>
      </div>

      {/* Results */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-4 pb-4">
          {loading && exercises.length === 0 ? (
            <ListSkeleton rows={5} />
          ) : filteredExercises.length > 0 ? (
            <div className="space-y-2">
              {filteredExercises.map((exercise) => (
                <LibraryExerciseCard
                  key={exercise.id}
                  exercise={exercise}
                  onPreview={() => setPreviewExercise(exercise)}
                  onAdd={() => handleAddExercise(exercise)}
                  count={addedCounts[exercise.id] ?? 0}
                  translations={t}
                />
              ))}
            </div>
          ) : exercises.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Library className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>{t.workout.library.noExercisesInLibrary}</p>
              <p className="text-sm mt-1">{t.workout.library.createFirstExercise}</p>
              <Button
                className="mt-4"
                onClick={handleOpenCreateDialog}
              >
                <Plus className="h-4 w-4 mr-2" />
                {t.workout.library.createExercise}
              </Button>
            </div>
          ) : (
            <div className="text-center py-12 text-muted-foreground">
              <p>{t.workout.library.noExercisesFound}</p>
              <p className="text-sm mt-1">{t.workout.library.tryDifferentSearch}</p>
            </div>
          )}
        </div>
      </div>

      {/* Preview Dialog */}
      <ExercisePreviewDialog
        exercise={previewExercise}
        open={!!previewExercise}
        onOpenChange={(open) => !open && setPreviewExercise(null)}
        onAdd={() => previewExercise && handleAddExercise(previewExercise)}
        onEdit={() => previewExercise && handleOpenEditDialog(previewExercise)}
        onDelete={() => previewExercise && handleOpenDeleteDialog(previewExercise)}
        translations={t}
      />

      {/* Create/Edit Dialog */}
      <ExerciseFormDialog
        open={showFormDialog}
        onOpenChange={setShowFormDialog}
        onSaved={handleExerciseSaved}
        exerciseToEdit={exerciseToEdit}
        translations={t}
      />

      {/* Delete Confirmation Dialog */}
      <DeleteExerciseDialog
        exercise={exerciseToDelete}
        open={showDeleteDialog}
        onOpenChange={setShowDeleteDialog}
        onConfirm={handleExerciseDeleted}
        translations={t}
      />
    </div>
  );
};

export default MyLibraryBrowser;

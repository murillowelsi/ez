import { fill } from "@/lib/plural";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { GlassTabs } from "@/components/liquid-glass";
import { GlassInput } from "@/components/liquid-glass/glass-input";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";
import {
  catalogMuscleFilters,
  filterCatalog,
  loadCatalog,
  type CatalogExercise,
} from "@/services/exerciseCatalogService";
import { catalogExerciseDbId, importExerciseFromCatalog } from "@/services/exercisesService";
import type { Exercise, MuscleGroup } from "@/types/exercise";
import { muscleGroupLabels } from "@/types/exercise";
import { AlertCircle, Loader2, Plus, RotateCw, Search, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { AddExerciseButton } from "./AddExerciseButton";
import { ANIMATION_BACKDROP, ExerciseAnimation } from "./ExerciseAnimation";
import { ExerciseFrames } from "./ExerciseFrames";
import { openRepsInstructions } from "@/data/openRepsInstructions";
import { openRepsFor, openRepsName, openRepsStill } from "@/data/openReps";
import { ListSkeleton } from "@/components/feedback/skeletons";

interface ExerciseCatalogBrowserProps {
  onExerciseImported: (exercise: Exercise) => void;
  /** How many times each catalog exercise (by its exerciseDbId) is already in the workout */
  addedCounts?: Record<string, number>;
}

const PAGE = 40;

/** Browse the free exercise catalog; adding one copies it (and its photos) into the library */
const animationOf = (item: CatalogExercise) => openRepsFor({ exerciseDbId: catalogExerciseDbId(item.id) });

const ExerciseCatalogBrowser = ({ onExerciseImported, addedCounts = {} }: ExerciseCatalogBrowserProps) => {
  const { user } = useAuth();
  const { toast } = useToast();
  const { t, language } = useLanguage();
  const tl = t.workout.library;
  const muscleLabel = (m: MuscleGroup) => t.workout.muscleGroups[m] || muscleGroupLabels[m];
  const equipmentLabel = (e: string) =>
    (t.workout.equipmentTypes as Record<string, string>)[e] || e;

  const [all, setAll] = useState<CatalogExercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [muscle, setMuscle] = useState<MuscleGroup | undefined>();
  const [limit, setLimit] = useState(PAGE);
  const [importing, setImporting] = useState<string | null>(null);
  const [preview, setPreview] = useState<CatalogExercise | null>(null);

  const load = () => {
    setLoading(true);
    setFailed(false);
    loadCatalog()
      .then(setAll)
      .catch((error) => {
        console.error("Error loading exercise catalog:", error);
        setFailed(true);
      })
      .finally(() => setLoading(false));
  };
  useEffect(load, []);

  const results = useMemo(() => filterCatalog(all, { query, muscle }), [all, query, muscle]);
  useEffect(() => setLimit(PAGE), [query, muscle]);
  const previewAnimation = preview && animationOf(preview);
  const previewSteps =
    (previewAnimation && openRepsInstructions[previewAnimation]?.[language === "pt" ? "pt" : "en"]) || preview?.instructions || [];

  const handleAdd = async (item: CatalogExercise) => {
    if (!user || importing) return;
    setImporting(item.id);
    try {
      const exercise = await importExerciseFromCatalog(item, user.uid);
      onExerciseImported(exercise);
    } catch (error) {
      console.error("Error importing exercise:", error);
      toast({ title: t.workout.common.error, description: t.workout.toast.failedToImport, variant: "destructive" });
    } finally {
      setImporting(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pb-3 space-y-3">
        <GlassInput
          type="search"
          size="lg"
          className="w-full"
          start={<Search />}
          clearLabel={t.admin.assign.clearAll}
          aria-label={tl.searchExercises}
          placeholder={tl.searchExercises}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <div className="max-w-full overflow-x-auto scrollbar-hide">
          <GlassTabs
            size="sm"
            aria-label={t.workout.exerciseForm.muscleGroups}
            value={muscle ?? "all"}
            onValueChange={(m) => setMuscle(m === "all" ? undefined : (m as MuscleGroup))}
            options={[
              { value: "all", label: t.admin.assign.allTypes },
              ...catalogMuscleFilters.map((m) => ({ value: m as string, label: muscleLabel(m) })),
            ]}
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto">
        <div className="px-4 pb-4">
          {loading && all.length === 0 ? (
            <ListSkeleton rows={5} />
          ) : failed ? (
            <div className="flex flex-col items-center text-center py-12 text-muted-foreground">
              <AlertCircle className="h-10 w-10 mb-3 opacity-60" />
              <p className="text-sm">{tl.catalogUnavailable}</p>
              <Button variant="outline" size="sm" className="mt-4 rounded-full" onClick={load}>
                <RotateCw className="h-4 w-4 mr-1.5" />
                {tl.retry}
              </Button>
            </div>
          ) : results.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <p>{tl.noExercisesFound}</p>
              <p className="text-sm mt-1">{tl.tryDifferentSearch}</p>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs text-muted-foreground">{fill(tl.catalogCount, { n: results.length })}</p>
              {results.slice(0, limit).map((item) => {
                const animation = animationOf(item);
                return (
                <div
                  key={item.id}
                  onClick={() => setPreview(item)}
                  className="flex items-center gap-3 glass-panel p-3 hover:border-primary/50 transition-colors cursor-pointer"
                >
                  <img
                    src={animation ? openRepsStill(animation) : item.images[0]}
                    alt=""
                    loading="lazy"
                    className={cn("w-11 h-11 rounded-full object-cover shrink-0", animation ? ANIMATION_BACKDROP : "bg-white")}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm truncate">{openRepsName(animation, language) ?? item.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{item.muscleGroups.slice(0, 2).map(muscleLabel).join(" · ")}</p>
                  </div>
                  <AddExerciseButton
                    count={addedCounts[catalogExerciseDbId(item.id)] ?? 0}
                    loading={importing === item.id}
                    onClick={() => handleAdd(item)}
                    label={tl.addToWorkout}
                  />
                </div>
                );
              })}
              {results.length > limit && (
                <Button variant="ghost" className="w-full" onClick={() => setLimit((l) => l + PAGE)}>
                  {tl.showMore}
                </Button>
              )}
              <p className="pt-2 text-center text-[11px] text-muted-foreground">{tl.catalogSource}</p>
            </div>
          )}
        </div>
      </div>

      {/* Preview: the movement plays as start ↔ end photos */}
      <ResponsiveModal
        open={!!preview}
        onOpenChange={(open) => !open && setPreview(null)}
        title={openRepsName(previewAnimation, language) ?? preview?.name ?? ""}
        description={preview ? preview.muscleGroups.map(muscleLabel).join(" · ") : undefined}
        size="md"
        footer={
          preview && (
            <Button
              className="w-full rounded-full h-11"
              disabled={importing === preview.id}
              onClick={async () => {
                await handleAdd(preview);
                setPreview(null);
              }}
            >
              {importing === preview.id ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Plus className="h-4 w-4 mr-2" />}
              {tl.addToWorkout}
            </Button>
          )
        }
      >
        {preview && (
          <div className="space-y-4">
            {previewAnimation ? (
              <ExerciseAnimation id={previewAnimation} alt={preview.name} className="aspect-square mx-auto max-w-xs rounded-2xl" />
            ) : (
              <ExerciseFrames images={preview.images} alt={preview.name} className="aspect-4/3 rounded-2xl" />
            )}
            <div className="flex flex-wrap gap-1.5">
              <Badge variant="outline">{equipmentLabel(preview.equipment)}</Badge>
              {preview.secondaryMuscles.map((m) => (
                <Badge key={m} variant="secondary" className="capitalize">
                  {m}
                </Badge>
              ))}
            </div>
            {previewSteps.length > 0 && (
              <ol className="text-sm space-y-1.5 list-decimal list-inside text-muted-foreground">
                {previewSteps.map((step, i) => (
                  <li key={i}>{step}</li>
                ))}
              </ol>
            )}
          </div>
        )}
      </ResponsiveModal>
    </div>
  );
};

export default ExerciseCatalogBrowser;

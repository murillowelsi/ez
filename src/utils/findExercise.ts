import { isSuggestedWorkoutId } from "@/data/suggestedWorkouts";
import type { Exercise, WorkoutExercise } from "@/types/exercise";

/**
 * The library entry of an exercise in a workout: by id, or by name for old workouts.
 * A suggested exercise brings its own content: one of the coach's with the same
 * name ("Superman") must not replace it.
 */
export const findExercise = (exercises: Exercise[], item: WorkoutExercise): Exercise | undefined =>
  exercises.find((e) => e.id === item.exerciseId) ??
  (item.exerciseName && !isSuggestedWorkoutId(item.exerciseId) ? exercises.find((e) => e.name === item.exerciseName) : undefined);

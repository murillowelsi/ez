import { getAllWorkouts } from "@/services/workoutsService";
import type { Workout, WorkoutFormData } from "@/types/workout";
import { findSameWorkout } from "@/utils/quickWorkout";

/** The library workout a new one would repeat. A failed check never stops the coach from saving. */
export const findLibraryTwin = async (data: WorkoutFormData): Promise<Workout | undefined> => {
  try {
    return findSameWorkout(await getAllWorkouts(), data);
  } catch (error) {
    console.error("Error checking for a repeated workout:", error);
    return undefined;
  }
};

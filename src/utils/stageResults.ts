import type { WorkoutStage } from "@/types/workout";
import type { AssignmentWithWorkout, StageTimeData } from "@/types/workoutAssignment";

const PACE_TYPES = ["pace", "targetPace", "cssBasedPace"];

/** The coach's pace for a stage in seconds; paces are stored as 5.30 = 5:30 */
const plannedSeconds = (stage: WorkoutStage): number | undefined => {
  if (!PACE_TYPES.includes(stage.intensity?.type)) return undefined;
  const pace = stage.intensity.min ?? stage.intensity.value;
  if (!pace) return undefined;
  const minutes = Math.floor(pace);
  return minutes * 60 + Math.round((pace - minutes) * 100);
};

/**
 * Stage times the athlete really had. Finishing a workout used to save the planned pace of each stage
 * as if it had been done, so a time equal to the plan says nothing and is left out.
 */
export const measuredStageTimes = (assignment: AssignmentWithWorkout): (StageTimeData & { time: number })[] =>
  (assignment.activityData?.stageTimes ?? []).filter((s): s is StageTimeData & { time: number } => {
    const stage = assignment.workout.stages?.[s.stageIndex];
    return !!stage && s.time != null && s.time !== plannedSeconds(stage);
  });

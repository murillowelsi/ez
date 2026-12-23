import { subscribeToAthleteZones } from "@/services/athleteRecordsService";
import type { AthleteZones } from "@/utils/zones";
import { useEffect, useState } from "react";

/** One athlete's zones: null while loading, {} when none are set. On an error the workouts just show "Z2". */
export const useAthleteZones = (athleteId: string | undefined) => {
  const [state, setState] = useState<{ athleteId?: string; zones: AthleteZones | null; failed: boolean }>({ zones: null, failed: false });
  useEffect(() => {
    if (!athleteId) return;
    return subscribeToAthleteZones(
      athleteId,
      (zones) => setState({ athleteId, zones, failed: false }),
      (error) => {
        console.error("Error loading zones:", error);
        setState({ athleteId, zones: null, failed: true });
      }
    );
  }, [athleteId]);
  // Never one athlete's numbers under another's name while the next ones load
  return state.athleteId === athleteId ? state : { zones: null, failed: false };
};

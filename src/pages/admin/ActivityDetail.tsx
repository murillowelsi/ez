import AdminLayout from "@/components/AdminLayout";
import { BackButton } from "@/components/BackButton";
import { WorkoutResult } from "@/components/athlete/WorkoutResult";
import { DetailSkeleton } from "@/components/feedback/skeletons";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { Card } from "@/components/ui/card";
import { useLanguage } from "@/contexts/LanguageContext";
import { getPublicProfile } from "@/services/usersService";
import { subscribeToAssignmentsByAthlete } from "@/services/workoutAssignmentsService";
import type { AssignmentWithWorkout } from "@/types/workoutAssignment";
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";

/** The coach's view of one workout an athlete did (the athlete sees the same on their workout page) */
const ActivityDetail = () => {
  const { id, athleteId } = useParams<{ id: string; athleteId: string }>();
  const navigate = useNavigate();
  const { t } = useLanguage();
  const ta = t.athlete.activity;
  const [history, setHistory] = useState<AssignmentWithWorkout[]>([]);
  const [athlete, setAthlete] = useState<{ name: string; photoURL?: string | null }>({ name: "" });

  useEffect(() => {
    if (!athleteId) return;
    getPublicProfile(athleteId).then((u) => u && setAthlete({ name: u.displayName || "Athlete", photoURL: u.photoURL }));
    return subscribeToAssignmentsByAthlete(athleteId, setHistory);
  }, [athleteId]);

  const assignment = history.find((a) => a.id === id);

  return (
    <AdminLayout>
      <div className="mx-auto w-full max-w-2xl">
        {!assignment ? (
          <DetailSkeleton className="p-4" label={ta.loading} />
        ) : (
          <>
            <header className="flex h-14 items-center gap-3 px-4">
              <BackButton className="!h-10 w-10" onClick={() => navigate(-1)} />
              <h1 className="line-clamp-2 min-w-0 flex-1 text-center font-display text-[17px] font-bold leading-tight text-balance">{assignment.workout.name}</h1>
              <span aria-hidden className="w-10 shrink-0" />
            </header>
            <div className="space-y-3 px-4 pt-2 pb-4">
              <WorkoutResult
                assignment={assignment}
                history={history}
                athlete={{
                  name: athlete.name,
                  avatar: (
                    <CachedAvatar
                      src={athlete.photoURL}
                      alt={athlete.name}
                      fallback={athlete.name.charAt(0).toUpperCase()}
                      className="h-11 w-11 shrink-0"
                      fallbackClassName="bg-primary text-primary-foreground font-semibold"
                    />
                  ),
                }}
              />
              {assignment.workout.notes && (
                <Card className="px-5 py-4">
                  <h2 className="mb-1 text-[13px] text-muted-foreground">{ta.notes}</h2>
                  <p className="text-[15px] whitespace-pre-wrap">{assignment.workout.notes}</p>
                </Card>
              )}
            </div>
          </>
        )}
      </div>
    </AdminLayout>
  );
};

export default ActivityDetail;

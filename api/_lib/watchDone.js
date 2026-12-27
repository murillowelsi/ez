/**
 * Ticks off in EZ what the athlete recorded: Intervals.icu pairs an activity with the planned event,
 * and the event carries our assignment id. Only paired activities are used.
 */
import { FieldValue } from 'firebase-admin/firestore';
import * as intervals from './intervals.js';
import { connectionRef, dayString, externalId } from './watchConnection.js';

const DAY = 86400000;
const BACK_DAYS = 7;
const PREFIX = externalId('');
const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v));
const round = (n, digits = 0) => (n ? Number(n.toFixed(digits)) : undefined);

/** The activity in the fields and units of our activityData (km, but metres for swimming) */
export function resultOf(activity, type) {
  const seconds = activity.moving_time || activity.elapsed_time || undefined;
  const meters = activity.distance || activity.icu_distance || 0;
  const km = meters / 1000;
  const base = { elapsedTime: seconds, avgHeartRate: round(activity.average_heartrate), device: activity.device_name || undefined };
  if (type === 'running') return clean({ ...base, distance: round(km, 2), avgPace: seconds && km ? round(seconds / km) : undefined });
  if (type === 'swimming') return clean({ ...base, distance: round(meters), avgPace: seconds && meters ? round(seconds / (meters / 100)) : undefined });
  if (type === 'cycling') {
    const avgSpeed = seconds && km ? round(km / (seconds / 3600), 1) : undefined;
    return clean({ ...base, distance: round(km, 2), avgSpeed, avgPower: round(activity.icu_average_watts) });
  }
  return clean(base);
}

/** Once per activity, so a workout the athlete resets afterwards stays reset */
const complete = (db, uid, assignmentId, activity, oldest) =>
  db.runTransaction(async (tx) => {
    const ref = db.collection('workoutAssignments').doc(assignmentId);
    const connection = connectionRef(db, uid);
    const assignment = (await tx.get(ref)).data();
    const data = (await tx.get(connection)).data();
    if (!data?.token || assignment?.athleteId !== uid) return false;
    if (data.imported?.[assignmentId]?.activity === activity.id) return false;
    const workout = (await tx.get(db.collection('workouts').doc(assignment.workoutId))).data();

    const recent = Object.entries(data.imported || {}).filter(([, i]) => i.day >= oldest);
    const day = String(activity.start_date_local || '').slice(0, 10) || dayString(Date.now());
    tx.update(connection, { imported: { ...Object.fromEntries(recent), [assignmentId]: { activity: activity.id, day } } });
    // Ticked off by hand: what the athlete typed stays
    if (assignment.completedAt) return false;

    const start = Date.parse(activity.start_date);
    const result = resultOf(activity, workout?.type);
    tx.update(ref, {
      completedAt: Number.isNaN(start) ? FieldValue.serverTimestamp() : new Date(start + (activity.elapsed_time || 0) * 1000),
      skipped: false,
      activityData: { ...assignment.activityData, ...result },
      ...(workout?.type === 'strength' && result.elapsedTime ? { totalTime: result.elapsedTime } : {}),
      updatedAt: FieldValue.serverTimestamp(),
    });
    return true;
  });

/** Looks at the last days of the athlete and returns how many workouts were ticked off */
export async function markDone(db, uid, { token, activities: allowed }) {
  if (!allowed) return 0;
  const oldest = dayString(Date.now() - BACK_DAYS * DAY);
  const newest = dayString(Date.now() + 2 * DAY);
  const paired = (await intervals.listActivities(token, oldest, newest)).filter((a) => a.paired_event_id);
  if (!paired.length) return 0;

  const events = await intervals.listEvents(token, oldest, newest);
  const assignmentOf = new Map(
    events.filter((e) => String(e.external_id || '').startsWith(PREFIX)).map((e) => [e.id, e.external_id.slice(PREFIX.length)])
  );
  let marked = 0;
  for (const activity of paired) {
    const id = assignmentOf.get(activity.paired_event_id);
    if (id && ID_RE.test(id) && (await complete(db, uid, id, activity, oldest))) marked++;
  }
  return marked;
}

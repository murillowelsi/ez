/**
 * Ticks off in EZ what the athlete recorded. The planned event carries our assignment id; the activity
 * reaches it through Intervals.icu's pairing or, without one, through the name the watch gave it.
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

const lasted = (activity) => activity.moving_time || activity.elapsed_time || 0;
const dayOf = (item) => String(item.start_date_local || '').slice(0, 10);

/** Intervals.icu pairs only what comes close to the plan. One cut short still has the workout's name */
const startedFrom = (activity, event) =>
  !!activity.name && activity.name === event.name && activity.type === event.type && dayOf(activity) === dayOf(event);

/** Once per activity, so a workout the athlete resets afterwards stays reset */
const complete = (db, uid, assignmentId, activity, oldest) =>
  db.runTransaction(async (tx) => {
    const ref = db.collection('workoutAssignments').doc(assignmentId);
    const connection = connectionRef(db, uid);
    const assignment = (await tx.get(ref)).data();
    const data = (await tx.get(connection)).data();
    if (!data?.token || assignment?.athleteId !== uid) return false;
    const before = data.imported?.[assignmentId];
    if (before?.activity === activity.id) return false;
    const workout = (await tx.get(db.collection('workouts').doc(assignment.workoutId))).data();

    // What the athlete typed stays. A longer recording only takes over from what the watch itself wrote
    const untouched = ['elapsedTime', 'distance'].every((k) => assignment.activityData?.[k] === before?.wrote?.[k]);
    const replaces = !!before?.wrote && untouched && lasted(activity) > (before.wrote.elapsedTime || 0);
    const write = !assignment.completedAt || replaces;

    const result = resultOf(activity, workout?.type);
    const recent = Object.entries(data.imported || {}).filter(([, i]) => i.day >= oldest);
    const record = {
      activity: activity.id,
      day: dayOf(activity) || dayString(Date.now()),
      ...(write ? { wrote: clean({ elapsedTime: result.elapsedTime, distance: result.distance }) } : {}),
    };
    tx.update(connection, { imported: { ...Object.fromEntries(recent), [assignmentId]: record } });
    if (!write) return false;

    const start = Date.parse(activity.start_date);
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
  const activities = await intervals.listActivities(token, oldest, newest);
  if (!activities.length) return 0;

  const ours = (await intervals.listEvents(token, oldest, newest)).filter((e) => String(e.external_id || '').startsWith(PREFIX));
  // One activity per workout: the longest
  const found = new Map();
  for (const activity of activities) {
    const event = ours.find((e) => (activity.paired_event_id ? e.id === activity.paired_event_id : startedFrom(activity, e)));
    const id = event?.external_id.slice(PREFIX.length);
    if (!id || !ID_RE.test(id)) continue;
    if (!found.has(id) || lasted(activity) > lasted(found.get(id))) found.set(id, activity);
  }

  let marked = 0;
  for (const [id, activity] of found) {
    if (await complete(db, uid, id, activity, oldest)) marked++;
  }
  return marked;
}

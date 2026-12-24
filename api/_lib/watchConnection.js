/** Shared by api/watch.js and api/user-account.js: where the athlete's Intervals.icu access lives, and how to drop it */
import * as intervals from './intervals.js';

export const connectionRef = (db, uid) => db.collection('watchConnections').doc(uid);
export const externalId = (assignmentId) => `ez-${assignmentId}`;
export const dayString = (ms) => new Date(ms).toISOString().slice(0, 10);

/** Forgets the token and takes back the workouts that are still ahead */
export async function forgetConnection(db, uid) {
  const ref = connectionRef(db, uid);
  const data = (await ref.get()).data();
  // Forgotten first: whatever Intervals answers, EZ has no access any more
  await ref.delete();
  if (!data?.token || data.expired) return;
  const from = dayString(Date.now());
  const ahead = Object.entries(data.sent || {}).filter(([, s]) => s.day >= from).map(([id]) => externalId(id));
  try {
    if (ahead.length) await intervals.deleteEvents(data.token, ahead);
    await intervals.revoke(data.token);
  } catch (err) {
    console.error('watch disconnect error:', err?.message || 'unauthorized');
  }
}

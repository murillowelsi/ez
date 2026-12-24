/**
 * Vercel Serverless Function: POST /api/watch
 *
 * Sends the planned workouts to the athlete's watch through their own Intervals.icu account.
 *   { idToken, action: "status" }              → { available, connected, expired, devices }
 *   { idToken, action: "start" }               → { url } to authorise EZ on Intervals.icu
 *   { idToken, action: "finish", code, state } → connects and sends what is planned
 *   { idToken, action: "disconnect", athleteId? } → takes the planned workouts back and forgets the token.
 *       Only the coach may name an athlete (when deleting them)
 *   { idToken, action: "sync", athleteIds?, workoutId? }
 *       An athlete syncs only themselves. The coach names the athletes, or a workout that changed.
 *
 * - The token lives in watchConnections/{uid}, which the Firestore rules close to every client.
 * - A sync compares what is planned with what was sent, so it can run any number of times.
 * - Intervals passes on the next 7 days to the watch by itself, so everything ahead is sent at once.
 *
 * Env vars: the ones of /api/notify plus those in _lib/intervals.js. Without the latter the feature
 * reports available: false and the app doesn't show it.
 */

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import * as intervals from './_lib/intervals.js';
import { toIntervalsWorkout } from './_lib/intervalsWorkout.js';

if (!getApps().length) {
  initializeApp({
    credential: cert({
      projectId: process.env.FIREBASE_PROJECT_ID,
      clientEmail: process.env.FIREBASE_CLIENT_EMAIL,
      privateKey: process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, '\n'),
    }),
  });
}

const db = getFirestore();
const adminAuth = getAuth();

const MAX_ATHLETES = 100;
const DAY = 86400000;
const AHEAD_DAYS = 90;
const LEASE_MS = 55 * 1000;
const STATE_MS = 15 * 60 * 1000;
const ACCOUNT_MS = 6 * 60 * 60 * 1000;
const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

const connectionRef = (uid) => db.collection('watchConnections').doc(uid);
const externalId = (assignmentId) => `ez-${assignmentId}`;
const dayString = (ms) => new Date(ms).toISOString().slice(0, 10);

// ─── Signed state: ties the answer of Intervals.icu to the athlete who asked ─────────────────────
const sign = (text) => createHmac('sha256', process.env.INTERVALS_CLIENT_SECRET).update(text).digest('base64url');

const makeState = (uid) => {
  const body = Buffer.from(JSON.stringify({ uid, exp: Date.now() + STATE_MS })).toString('base64url');
  return `${body}.${sign(body)}`;
};

const stateBelongsTo = (state, uid) => {
  const [body, signature] = String(state).split('.');
  if (!body || !signature) return false;
  const expected = Buffer.from(sign(body));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return false;
  const data = JSON.parse(Buffer.from(body, 'base64url').toString());
  return data.uid === uid && data.exp > Date.now();
};

// ─── Sync ───────────────────────────────────────────────────────────────────────────────────────
/** Only one sync per athlete at a time; a change that arrives meanwhile makes the running one go again */
const takeLease = (ref) =>
  db.runTransaction(async (tx) => {
    const data = (await tx.get(ref)).data();
    if (!data?.token || data.expired) return null;
    if ((data.leaseUntil || 0) > Date.now()) {
      tx.update(ref, { again: true });
      return null;
    }
    tx.update(ref, { leaseUntil: Date.now() + LEASE_MS, again: false });
    return data;
  });

/** Gives the lease back, unless something changed in the meantime: then returns true and keeps it */
const releaseLease = (ref, changes, mayGoAgain) =>
  db.runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return false;
    const again = mayGoAgain && snap.data().again === true;
    tx.update(ref, { ...changes, again: false, leaseUntil: again ? Date.now() + LEASE_MS : 0 });
    return again;
  });

async function plannedEvents(uid, lthr, from, to) {
  const [assignments, zonesSnap] = await Promise.all([
    db.collection('workoutAssignments').where('athleteId', '==', uid).get(),
    db.collection('athleteRecords').doc(uid).collection('zones').doc('main').get(),
  ]);
  const zones = zonesSnap.exists ? zonesSnap.data() : null;
  const ahead = assignments.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((a) => typeof a.scheduledDay === 'string' && a.scheduledDay >= from && a.scheduledDay <= to && !a.skipped && !a.selfLogged);

  const workouts = new Map();
  await Promise.all(
    [...new Set(ahead.map((a) => a.workoutId))].map(async (id) => {
      const snap = await db.collection('workouts').doc(id).get();
      if (snap.exists) workouts.set(id, snap.data());
    })
  );

  const events = new Map();
  for (const a of ahead) {
    const workout = workouts.get(a.workoutId);
    if (!workout) continue;
    const { type, name, description, target } = toIntervalsWorkout(workout, { zones, lthr: lthr?.[workout.type] || undefined });
    if (!description) continue;
    events.set(a.id, {
      done: !!a.completedAt,
      day: a.scheduledDay,
      event: { category: 'WORKOUT', start_date_local: `${a.scheduledDay}T00:00:00`, type, name, description, target, external_id: externalId(a.id) },
    });
  }
  return events;
}

const hashOf = (event) => createHash('sha256').update(JSON.stringify(event)).digest('base64url').slice(0, 16);

async function syncOnce(uid, connection) {
  // One day back: it can still be yesterday where the athlete is
  const from = dayString(Date.now() - DAY);
  const to = dayString(Date.now() + AHEAD_DAYS * DAY);
  const fresh = connection.lthr && Date.now() - (connection.accountAt || 0) < ACCOUNT_MS;
  const account = fresh ? null : await intervals.getAccount(connection.token);
  const planned = await plannedEvents(uid, account?.lthr ?? connection.lthr, from, to);

  // Days that passed stay on the athlete's calendar as they were
  const sent = Object.fromEntries(Object.entries(connection.sent || {}).filter(([, s]) => s.day >= from));
  const gone = Object.keys(sent).filter((id) => !planned.has(id));
  const changed = [...planned].filter(([id, p]) => !p.done && sent[id]?.hash !== hashOf(p.event));

  if (gone.length) await intervals.deleteEvents(connection.token, gone.map(externalId));
  gone.forEach((id) => delete sent[id]);
  for (let i = 0; i < changed.length; i += 50) {
    await intervals.saveEvents(connection.token, changed.slice(i, i + 50).map(([, p]) => p.event));
  }
  changed.forEach(([id, p]) => { sent[id] = { day: p.day, hash: hashOf(p.event) }; });
  return { sent, ...(account ? { ...account, accountAt: Date.now() } : {}) };
}

/** Brings the athlete's Intervals calendar in line with what is planned. Returns whether it is up to date */
async function syncAthlete(uid) {
  const ref = connectionRef(uid);
  let connection = await takeLease(ref);
  if (!connection) return false;
  try {
    for (let round = 0; ; round++) {
      const changes = await syncOnce(uid, connection);
      if (!(await releaseLease(ref, changes, round < 3))) return true;
      connection = { ...connection, ...changes };
    }
  } catch (err) {
    const expired = err instanceof intervals.Unauthorized;
    await releaseLease(ref, expired ? { expired: true } : {}, false);
    if (!expired) console.error('watch sync error:', err?.message || 'unknown');
    return false;
  }
}

const isDay = (a, from) => typeof a.scheduledDay === 'string' && a.scheduledDay >= from;

async function athletesOfWorkout(workoutId) {
  const snap = await db.collection('workoutAssignments').where('workoutId', '==', workoutId).get();
  const from = dayString(Date.now() - DAY);
  return [...new Set(snap.docs.map((d) => d.data()).filter((a) => isDay(a, from)).map((a) => a.athleteId))];
}

// ─── Handler ────────────────────────────────────────────────────────────────────────────────────
const status = (data) => ({
  available: true,
  connected: !!data?.token && !data.expired,
  expired: !!data?.expired,
  devices: data?.devices || [],
});

const isAdmin = async (uid) => {
  const snap = await db.collection('users').doc(uid).get();
  return snap.exists && snap.data().role === 'admin';
};

const actions = {
  async status({ uid, body }) {
    const ref = connectionRef(uid);
    const data = (await ref.get()).data();
    if (!data?.token || data.expired || !body.refresh) return status(data);
    try {
      const account = await intervals.getAccount(data.token);
      await ref.update({ ...account, accountAt: Date.now() });
      return status({ ...data, ...account });
    } catch (err) {
      if (!(err instanceof intervals.Unauthorized)) throw err;
      await ref.update({ expired: true });
      return status({ ...data, expired: true });
    }
  },

  start: async ({ uid }) => ({ url: intervals.authorizeUrl(makeState(uid)) }),

  async finish({ uid, body }) {
    if (typeof body.code !== 'string' || !stateBelongsTo(body.state, uid)) return null;
    const token = await intervals.exchangeCode(body.code);
    const account = await intervals.getAccount(token);
    await connectionRef(uid).set({ token, ...account, accountAt: Date.now(), sent: {}, connectedAt: FieldValue.serverTimestamp() });
    await syncAthlete(uid);
    return status({ token, ...account });
  },

  async disconnect({ uid, body }) {
    const { athleteId = uid } = body;
    if (typeof athleteId !== 'string' || !ID_RE.test(athleteId)) return null;
    if (athleteId !== uid && !(await isAdmin(uid))) return false;
    const ref = connectionRef(athleteId);
    const data = (await ref.get()).data();
    // Forgotten first: whatever Intervals answers, EZ has no access any more
    await ref.delete();
    if (data?.token && !data.expired) {
      const from = dayString(Date.now());
      const ahead = Object.entries(data.sent || {}).filter(([, s]) => s.day >= from).map(([id]) => externalId(id));
      try {
        if (ahead.length) await intervals.deleteEvents(data.token, ahead);
        await intervals.revoke(data.token);
      } catch (err) {
        console.error('watch disconnect error:', err?.message || 'unauthorized');
      }
    }
    return status(null);
  },

  async sync({ uid, body }) {
    const { athleteIds, workoutId } = body;
    let targets = [uid];
    if (athleteIds !== undefined || workoutId !== undefined) {
      if (!(await isAdmin(uid))) return false;
      if (workoutId !== undefined) {
        if (typeof workoutId !== 'string' || !ID_RE.test(workoutId)) return null;
        targets = await athletesOfWorkout(workoutId);
      } else {
        if (!Array.isArray(athleteIds) || athleteIds.length > MAX_ATHLETES || !athleteIds.every((id) => typeof id === 'string' && ID_RE.test(id))) return null;
        targets = [...new Set(athleteIds)];
      }
    }
    const results = await Promise.all(targets.map(syncAthlete));
    return { synced: results.filter(Boolean).length };
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  const action = Object.hasOwn(actions, body.action) ? actions[body.action] : null;
  if (!action || typeof body.idToken !== 'string' || !body.idToken) return res.status(400).json({ error: 'Invalid request' });

  let uid;
  try {
    uid = (await adminAuth.verifyIdToken(body.idToken)).uid;
  } catch {
    return res.status(401).json({ error: 'Invalid auth token' });
  }
  if (!intervals.isConfigured()) return res.status(200).json({ available: false });

  try {
    const result = await action({ uid, body });
    if (result === null) return res.status(400).json({ error: 'Invalid request' });
    if (result === false) return res.status(403).json({ error: 'Forbidden' });
    return res.status(200).json(result);
  } catch (err) {
    if (err instanceof intervals.Unauthorized) return res.status(400).json({ error: 'Not authorised' });
    console.error('watch error:', body.action, err?.message || 'unknown');
    return res.status(502).json({ error: 'Intervals.icu is not answering' });
  }
}

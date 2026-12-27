/**
 * Vercel Serverless Function: POST /api/watch
 *
 * Sends the planned workouts to the athlete's watch through their own Intervals.icu account, and
 * ticks them off when the watch brings back the activity.
 *   { idToken, action: "status" }              → { available, connected, expired, devices, marksDone }
 *   { idToken, action: "start" }               → { url } to authorise EZ on Intervals.icu
 *   { idToken, action: "finish", code, state } → connects and sends what is planned
 *       If the athlete left a permission out, nothing is kept and `missing` names it
 *   { idToken, action: "disconnect" }          → takes the planned workouts back and forgets the token
 *   { idToken, action: "sync", athleteIds?, workoutId? }
 *       An athlete syncs only themselves. The coach names the athletes, or a workout that changed.
 *   { secret, events }                         → webhook of Intervals.icu: there are new activities
 *
 * - The token lives in watchConnections/{uid}, which the Firestore rules close to every client.
 * - A sync compares what is planned with what was sent, so it can run any number of times.
 * - Intervals passes on the next 7 days to the watch by itself, so everything ahead is sent at once.
 *
 * Env vars: the ones of /api/notify plus those in _lib/intervals.js. Without the latter the feature
 * reports available: false and the app doesn't show it. INTERVALS_WEBHOOK_SECRET turns the webhook on.
 */

import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore, FieldValue } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import * as intervals from './_lib/intervals.js';
import { connectionRef as connectionIn, dayString, externalId, forgetConnection } from './_lib/watchConnection.js';
import { toIntervalsWorkout } from './_lib/intervalsWorkout.js';
import { markDone } from './_lib/watchDone.js';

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
const PARALLEL_SYNCS = 4;
const DAY = 86400000;
const AHEAD_DAYS = 90;
const LEASE_MS = 55 * 1000;
const STATE_MS = 15 * 60 * 1000;
const ACCOUNT_MS = 6 * 60 * 60 * 1000;
const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

const connectionRef = (uid) => connectionIn(db, uid);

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

/** A few at a time, so each athlete's lease only starts when their turn comes */
async function inTurns(items, fn) {
  const results = [];
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i]);
    }
  };
  await Promise.all(Array.from({ length: Math.min(PARALLEL_SYNCS, items.length) }, worker));
  return results;
}

/** Ticks off what the athlete recorded. Never stops the rest: what fails is picked up next time */
async function checkDone(uid) {
  const ref = connectionRef(uid);
  const connection = (await ref.get()).data();
  if (!connection?.token || connection.expired) return;
  try {
    await markDone(db, uid, connection);
  } catch (err) {
    if (err instanceof intervals.Unauthorized) await ref.update({ expired: true });
    else console.error('watch done error:', err?.message || 'unknown');
  }
}

const sameText = (given, expected) => {
  const [a, b] = [Buffer.from(String(given)), Buffer.from(expected)];
  return a.length === b.length && timingSafeEqual(a, b);
};

/** The webhook only says whose activities changed; they are then read with that athlete's own token */
async function activitiesChanged(events) {
  const ids = [...new Set(events.filter((e) => String(e?.type).startsWith('ACTIVITY_')).map((e) => e.athlete_id))]
    .filter((id) => typeof id === 'string' && id)
    .slice(0, MAX_ATHLETES);
  const found = await Promise.all(ids.map((id) => db.collection('watchConnections').where('icuId', '==', id).get()));
  await inTurns(found.flatMap((snap) => snap.docs.map((d) => d.id)), checkDone);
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
  marksDone: !!data?.token && !data.expired && !!data.activities,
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
    const { token, missing, activities } = await intervals.exchangeCode(body.code);
    const ref = connectionRef(uid);
    const before = (await ref.get()).data();
    if (missing.length) {
      // EZ can't work with part of it, so it keeps none; the next try asks for all again
      await intervals.revoke(token).catch(() => {});
      if (before) await ref.update({ expired: true });
      return { ...status(before ? { ...before, expired: true } : null), missing };
    }
    const account = await intervals.getAccount(token);
    // Connecting again keeps track of what was sent, and sends it again (it may be another account)
    const sent = Object.fromEntries(Object.entries(before?.sent || {}).map(([id, s]) => [id, { ...s, hash: '' }]));
    const data = { token, activities, ...account, accountAt: Date.now(), sent, imported: before?.imported || {} };
    await ref.set({ ...data, connectedAt: FieldValue.serverTimestamp() });
    await syncAthlete(uid);
    await checkDone(uid);
    return status(data);
  },

  async disconnect({ uid }) {
    await forgetConnection(db, uid);
    return status(null);
  },

  async sync({ uid, body }) {
    const { athleteIds, workoutId } = body;
    let targets = [uid];
    // The athlete's own app also asks what was done, in case the webhook didn't get through
    if (athleteIds === undefined && workoutId === undefined) await checkDone(uid);
    else {
      if (!(await isAdmin(uid))) return false;
      if (workoutId !== undefined) {
        if (typeof workoutId !== 'string' || !ID_RE.test(workoutId)) return null;
        targets = await athletesOfWorkout(workoutId);
      } else {
        if (!Array.isArray(athleteIds) || athleteIds.length > MAX_ATHLETES || !athleteIds.every((id) => typeof id === 'string' && ID_RE.test(id))) return null;
        targets = [...new Set(athleteIds)];
      }
    }
    const results = await inTurns(targets, syncAthlete);
    return { synced: results.filter(Boolean).length };
  },
};

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const body = req.body || {};
  if (Array.isArray(body.events)) {
    const secret = process.env.INTERVALS_WEBHOOK_SECRET;
    if (!secret || !intervals.isConfigured()) return res.status(404).json({ error: 'Not found' });
    if (!sameText(body.secret, secret)) return res.status(401).json({ error: 'Invalid secret' });
    try {
      await activitiesChanged(body.events);
      return res.status(200).json({ ok: true });
    } catch (err) {
      console.error('watch webhook error:', err?.message || 'unknown');
      return res.status(502).json({ error: 'Try again' });
    }
  }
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

/**
 * Vercel Serverless Function: POST /api/user-account  { idToken, userId, action }
 *
 * What the coach does to somebody else's account. Only the Admin SDK can touch another person's
 * sign-in; without it a deleted person could still get in, and their email stayed taken.
 *
 * - "disable": blocks the sign-in and marks the person as disabled. Nothing is lost.
 * - "enable":  undoes that.
 * - "delete":  removes the sign-in and the personal data for good. Posts and comments in the feed,
 *              and testimonials, stay. Also works for a sign-in that has no user any more.
 *
 * Only admins may call it, and never for themselves. The sign-in goes first and users/{uid} last:
 * if something fails halfway, the list still shows the old state and doing it again finishes the job.
 *
 * Same env vars as /api/notify.
 */

import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { FieldValue, getFirestore } from 'firebase-admin/firestore';
import { getAuth } from 'firebase-admin/auth';
import { forgetConnection } from './_lib/watchConnection.js';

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

const ID_RE = /^[A-Za-z0-9_-]{1,128}$/;

// Collection → field that says whose it is
const OWNED = {
  workoutAssignments: 'athleteId',
  workoutChecklistInstances: 'userId',
  userChecklistTemplates: 'userId',
  athleteEvents: 'athleteId',
  eventChecklists: 'athleteId',
  subscriptionHistory: 'athleteId',
};

const removeSignIn = async (uid) => {
  try {
    await adminAuth.deleteUser(uid);
  } catch (err) {
    if (err?.code !== 'auth/user-not-found') throw err;
  }
};

async function removeData(uid, isCoach) {
  const found = await Promise.all(
    Object.entries(OWNED).map(([name, field]) => db.collection(name).where(field, '==', uid).get())
  );
  // A coach's chats are also the athletes' chats
  if (!isCoach) found.push(await db.collection('chats').where('participantIds', 'array-contains', uid).get());

  const refs = found.flatMap((snap) => snap.docs.map((d) => d.ref));
  refs.push(
    db.collection('athleteRecords').doc(uid),
    db.collection('publicProfiles').doc(uid),
    db.collection('restTimers').doc(uid),
    db.collection('pushThrottle').doc(`assign_${uid}`)
  );
  // With everything below each document (messages, notes, pain history, zones)
  for (let i = 0; i < refs.length; i += 20) {
    await Promise.all(refs.slice(i, i + 20).map((ref) => db.recursiveDelete(ref)));
  }
  await db.recursiveDelete(db.collection('users').doc(uid));
}

async function setDisabled(uid, disabled) {
  await adminAuth.updateUser(uid, { disabled });
  const user = db.collection('users').doc(uid);
  if (disabled) {
    // Every device has to sign in again, and gets no more pushes until then
    await adminAuth.revokeRefreshTokens(uid);
    await db.recursiveDelete(user.collection('fcmTokens'));
  }
  const mark = { disabled: disabled ? true : FieldValue.delete() };
  const profile = db.collection('publicProfiles').doc(uid);
  if ((await profile.get()).exists) await profile.update(mark);
  await user.update(mark);
}

async function remove(uid, isCoach) {
  await removeSignIn(uid);
  await forgetConnection(db, uid);
  await removeData(uid, isCoach);
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const { idToken, userId, action } = req.body || {};
  if (!['delete', 'disable', 'enable'].includes(action)) return res.status(400).json({ error: 'Invalid request' });
  if (typeof idToken !== 'string' || !idToken || typeof userId !== 'string' || !ID_RE.test(userId)) {
    return res.status(400).json({ error: 'Invalid request' });
  }

  let callerUid;
  try {
    callerUid = (await adminAuth.verifyIdToken(idToken)).uid;
  } catch {
    return res.status(401).json({ error: 'Invalid auth token' });
  }

  try {
    const caller = await db.collection('users').doc(callerUid).get();
    if (!caller.exists || caller.data().role !== 'admin' || caller.data().disabled) {
      return res.status(403).json({ error: 'Forbidden' });
    }
    if (userId === callerUid) return res.status(400).json({ error: 'Not for your own account' });

    const target = await db.collection('users').doc(userId).get();
    if (action === 'delete') {
      await remove(userId, target.exists && target.data().role === 'admin');
    } else {
      if (!target.exists) return res.status(404).json({ error: 'No such user' });
      await setDisabled(userId, action === 'disable');
    }
    return res.status(200).json({ done: true });
  } catch (err) {
    console.error('user-account error:', err?.code || err?.message || 'unknown');
    return res.status(500).json({ error: 'Could not change the account' });
  }
}

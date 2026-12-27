import { useSyncExternalStore } from "react";
import { auth } from "../lib/firebase";

/** The athlete's watch, reached through their own Intervals.icu account (api/watch.js) */
export interface WatchStatus {
  /** False while EZ has no Intervals.icu keys: nothing about watches shows then */
  available: boolean;
  connected: boolean;
  /** The athlete took the access back on Intervals.icu */
  expired: boolean;
  /** Brands that get the planned workouts */
  devices: string[];
  /** The athlete let EZ read their activities, so done workouts are ticked off by themselves */
  marksDone?: boolean;
  /** Only in the answer to "finish": permissions the athlete left out, so nothing was connected */
  missing?: string[];
}

const MAX_ATHLETES = 100; // same limit as api/watch.js

const post = async <T>(body: Record<string, unknown>): Promise<T> => {
  const user = auth.currentUser;
  if (!user) throw new Error("signed out");
  const res = await fetch("/api/watch", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken: await user.getIdToken(), ...body }),
  });
  if (!res.ok) throw new Error(`watch ${res.status}`);
  return res.json();
};

// ─── The signed-in athlete's own status, shared by settings and the watch page ───────────────────
let current: { uid: string; status: WatchStatus } | null = null;
const listeners = new Set<() => void>();

const keep = (uid: string | undefined, status: WatchStatus): WatchStatus => {
  if (uid && uid === auth.currentUser?.uid) current = { uid, status };
  listeners.forEach((listener) => listener());
  return status;
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useWatchStatus = (): WatchStatus | null =>
  useSyncExternalStore(subscribe, () => (current && current.uid === auth.currentUser?.uid ? current.status : null));

const own = async (body: Record<string, unknown>) => {
  const uid = auth.currentUser?.uid;
  return keep(uid, await post<WatchStatus>(body));
};

/** `refresh` asks Intervals.icu again which watches are on */
export const loadWatchStatus = (refresh = false) => own({ action: "status", refresh });
export const finishWatchConnection = (code: string, state: string) => own({ action: "finish", code, state });
export const disconnectWatch = () => own({ action: "disconnect" });

/** The address where the athlete lets EZ in */
export const startWatchConnection = async () => (await post<{ url: string }>({ action: "start" })).url;

/** When the athlete opens the app: catches up with anything that could not be sent before */
let openedFor: string | null = null;
export const refreshWatchOnOpen = async (uid: string) => {
  if (openedFor === uid) return;
  openedFor = uid;
  try {
    if ((await loadWatchStatus()).connected) await post({ action: "sync" });
  } catch {
    openedFor = null; // offline: the next screen tries again
  }
};

/**
 * Tell the server that the plan of these athletes changed. Call it after the change was saved.
 * Best effort: what doesn't get through goes along when the athlete opens the app.
 */
export const syncWatch = (athleteIds: string[]): void => {
  const uid = auth.currentUser?.uid;
  const ids = [...new Set(athleteIds)];
  if (!uid || !ids.length) return;
  if (ids.length === 1 && ids[0] === uid) {
    post({ action: "sync" }).catch(() => {});
    return;
  }
  for (let i = 0; i < ids.length; i += MAX_ATHLETES) {
    post({ action: "sync", athleteIds: ids.slice(i, i + MAX_ATHLETES) }).catch(() => {});
  }
};

/** A workout was edited: everybody who still has it ahead */
export const syncWatchOfWorkout = (workoutId: string): void => {
  post({ action: "sync", workoutId }).catch(() => {});
};

import { disableNetwork, enableNetwork } from "firebase/firestore";
import { db } from "./firebase";
import { canReloadNow } from "./safeReload";

/**
 * Phones freeze the app in the background. When it comes back, Firestore can
 * keep waiting on a connection that died meanwhile, and on iOS its local
 * database can stop answering too: every read then waits forever and the
 * screen stays on its skeleton. Here we reconnect, and reload as a last resort.
 */
const RESET_TIMEOUT_MS = 4_000;
const HIDDEN_BEFORE_RESET_MS = 20_000;
const RELOAD_GAP_MS = 5 * 60_000;
const RELOAD_KEY = "ez-stuck-reload-at";

/** "stuck" when the promise doesn't settle in time. */
export const settlesWithin = (work: Promise<unknown>, ms: number): Promise<"ok" | "stuck"> =>
  new Promise((resolve) => {
    const id = setTimeout(() => resolve("stuck"), ms);
    const done = () => {
      clearTimeout(id);
      resolve("ok");
    };
    work.then(done, done);
  });

let running: Promise<"ok" | "stuck"> | null = null;

/** Drops the current connection and opens a new one. Queued writes are kept. */
export const resetConnection = (): Promise<"ok" | "stuck"> => {
  running ??= settlesWithin(
    disableNetwork(db).finally(() => enableNetwork(db)),
    RESET_TIMEOUT_MS
  ).finally(() => (running = null));
  return running;
};

/** Reloads a stuck app: only when nothing can be lost, and not in a loop. */
export const reloadStuckApp = (): boolean => {
  if (!navigator.onLine || !canReloadNow()) return false;
  try {
    if (Date.now() - Number(sessionStorage.getItem(RELOAD_KEY) ?? 0) < RELOAD_GAP_MS) return false;
    sessionStorage.setItem(RELOAD_KEY, String(Date.now()));
  } catch {
    return false; // no storage, no loop protection
  }
  window.location.reload();
  return true;
};

/** Back from the background after a while: start with a fresh connection. */
export const watchConnection = () => {
  let hiddenAt: number | null = null;
  document.addEventListener("visibilitychange", async () => {
    if (document.visibilityState === "hidden") {
      hiddenAt = Date.now();
      return;
    }
    const away = hiddenAt === null ? 0 : Date.now() - hiddenAt;
    hiddenAt = null;
    if (away >= HIDDEN_BEFORE_RESET_MS && (await resetConnection()) === "stuck") reloadStuckApp();
  });
};

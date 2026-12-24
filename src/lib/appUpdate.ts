import { registerSW } from "virtual:pwa-register";
import { canReloadNow } from "./safeReload";

/**
 * New versions install by themselves: the service worker takes over as soon as
 * it is downloaded (skipWaiting in sw.ts), and the page reloads when the
 * person has just opened or returned to the app and hasn't touched it yet.
 * Otherwise it waits for the next return.
 */
const QUIET_MS = 15_000;
const CHECK_GAP_MS = 60_000;

export const startAppUpdates = () => {
  if (!("serviceWorker" in navigator)) return;

  let registration: ServiceWorkerRegistration | undefined;
  let lastCheck = Date.now();
  let shownAt = Date.now();
  let touched = false;
  let updated = false;
  // Without a controller this is the first install, not an update
  let controlled = !!navigator.serviceWorker.controller;

  const reloadIfQuiet = () => {
    if (!updated || touched || document.visibilityState !== "visible") return;
    if (Date.now() - shownAt <= QUIET_MS && canReloadNow()) window.location.reload();
  };

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (controlled) updated = true;
    controlled = true;
    reloadIfQuiet();
  });

  for (const type of ["pointerdown", "keydown"]) {
    document.addEventListener(type, () => (touched = true), { capture: true, passive: true });
  }

  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState !== "visible") return;
    shownAt = Date.now();
    touched = false;
    reloadIfQuiet();
    if (!updated && Date.now() - lastCheck > CHECK_GAP_MS) {
      lastCheck = Date.now();
      registration?.update().catch(() => {}); // offline: next time
    }
  });

  registerSW({ onRegisteredSW: (_url, r) => (registration = r) });
};

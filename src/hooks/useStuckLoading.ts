import { useEffect, useState } from "react";
import { reloadStuckApp, resetConnection } from "@/lib/connection";

const RESET_AFTER_MS = 10_000;
const GIVE_UP_AFTER_MS = 20_000;

/**
 * For first-load placeholders. After 10 s it reconnects; still loading after
 * 20 s, it reloads the app, or returns true so the screen offers a button when
 * reloading by itself isn't safe.
 */
export function useStuckLoading(): boolean {
  const [stuck, setStuck] = useState(false);
  useEffect(() => {
    const reset = window.setTimeout(() => void resetConnection(), RESET_AFTER_MS);
    const giveUp = window.setTimeout(() => {
      if (!reloadStuckApp()) setStuck(true);
    }, GIVE_UP_AFTER_MS);
    return () => {
      window.clearTimeout(reset);
      window.clearTimeout(giveUp);
    };
  }, []);
  return stuck;
}

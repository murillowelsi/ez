import { useEffect, useRef, useState } from "react";

const PULL_RESISTANCE = 0.5;
const MAX_PULL = 140;
const THRESHOLD = 80;

const isStandalonePWA = () => {
  if (typeof window === "undefined") return false;
  const displayMode = window.matchMedia?.("(display-mode: standalone)").matches;
  const iosStandalone = (window.navigator as Navigator & { standalone?: boolean }).standalone === true;
  return Boolean(displayMode || iosStandalone);
};

const hasScrolledAncestor = (target: EventTarget | null) => {
  let node = target as HTMLElement | null;
  while (node && node !== document.body && node !== document.documentElement) {
    if (node.scrollTop > 0) return true;
    node = node.parentElement;
  }
  return false;
};

/** Pulling the installed app down reloads it. On purpose it draws nothing on screen. */
export const PullToRefresh = () => {
  const [enabled, setEnabled] = useState(false);
  const pull = useRef(0);
  const startY = useRef<number | null>(null);
  const tracking = useRef(false);

  useEffect(() => {
    setEnabled(isStandalonePWA());
  }, []);

  useEffect(() => {
    if (!enabled) return;

    const handleTouchStart = (e: TouchEvent) => {
      if (window.scrollY > 0) return;
      if (hasScrolledAncestor(e.target)) return;
      // Full-screen layers with their own touch behaviour (the open conversation)
      if ((e.target as Element | null)?.closest?.("[data-no-pull]")) return;

      startY.current = e.touches[0].clientY;
      tracking.current = true;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (!tracking.current || startY.current === null) return;

      const delta = e.touches[0].clientY - startY.current;
      if (delta <= 0) {
        pull.current = 0;
        return;
      }

      pull.current = Math.min(delta * PULL_RESISTANCE, MAX_PULL);

      if (e.cancelable) e.preventDefault();
    };

    const handleTouchEnd = () => {
      if (!tracking.current) return;
      tracking.current = false;
      startY.current = null;

      const reload = pull.current >= THRESHOLD;
      pull.current = 0;
      if (reload) window.location.reload();
    };

    const handleTouchCancel = () => {
      tracking.current = false;
      startY.current = null;
      pull.current = 0;
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", handleTouchCancel, { passive: true });

    return () => {
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [enabled]);

  return null;
};

export default PullToRefresh;

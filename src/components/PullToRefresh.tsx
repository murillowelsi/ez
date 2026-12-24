import { useEffect, useRef, useState } from "react";

const PULL_RESISTANCE = 0.5;
const MAX_PULL = 110;
const THRESHOLD = 72;
/** Height the gap keeps while the page reloads */
const HOLD = 60;
/** Long enough for the spinner to be seen turning before the page goes */
const REFRESH_DELAY = 500;
const SPOKES = 8;
const SETTLE = "top 250ms ease-out";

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

/**
 * Pulling the installed app down reloads it: the page follows the finger and the iOS spinner
 * shows in the gap above it. The moves go straight to the DOM, so nothing re-renders mid-gesture.
 */
export const PullToRefresh = () => {
  const [enabled, setEnabled] = useState(false);
  const spinner = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setEnabled(isStandalonePWA());
  }, []);

  useEffect(() => {
    const el = spinner.current;
    if (!enabled || !el) return;

    let startY: number | null = null;
    let pull = 0;
    let gapTop = 0;
    let page: HTMLElement | null = null;
    let refreshing = false;
    let timer = 0;

    // `top`, not a transform: a transform would re-anchor the fixed bars inside the page
    const move = (distance: number, animate: boolean) => {
      pull = distance;
      if (page) {
        page.style.position = "relative";
        page.style.transition = animate ? SETTLE : "none";
        page.style.top = `${distance}px`;
      }
      el.style.transition = animate ? `${SETTLE}, opacity 200ms` : "none";
      el.style.top = `${gapTop + distance / 2}px`;
      el.style.opacity = distance > 0 ? "1" : "0";
      const shown = Math.round(Math.min(distance / THRESHOLD, 1) * SPOKES);
      Array.from(el.children[0].children).forEach((spoke, i) => {
        (spoke as SVGElement).style.visibility = refreshing || i < shown ? "visible" : "hidden";
      });
    };

    const release = () => {
      page?.style.removeProperty("position");
      page?.style.removeProperty("transition");
      page?.style.removeProperty("top");
    };

    const settle = () => {
      startY = null;
      if (pull === 0) return;
      move(0, true);
      timer = window.setTimeout(release, 260);
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (refreshing || e.touches.length > 1) return;
      if (window.scrollY > 0) return;
      if (hasScrolledAncestor(e.target)) return;
      const target = e.target as Element | null;
      // Sheets and dialogs live outside #root: dragging one down closes it, it must not reload
      if (!target?.closest?.("#root")) return;
      // Full-screen layers with their own touch behaviour (the open conversation)
      if (target.closest("[data-no-pull]")) return;

      window.clearTimeout(timer);
      release();
      page = target.closest("main") ?? document.querySelector("main");
      gapTop = Math.max(page?.getBoundingClientRect().top ?? 0, 0);
      startY = e.touches[0].clientY;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (startY === null || refreshing) return;

      const delta = e.touches[0].clientY - startY;
      if (delta <= 0) {
        if (pull > 0) {
          move(0, false);
          release();
        }
        return;
      }

      move(Math.min(delta * PULL_RESISTANCE, MAX_PULL), false);

      if (e.cancelable) e.preventDefault();
    };

    const handleTouchEnd = () => {
      if (startY === null || refreshing) return;
      if (pull < THRESHOLD) {
        settle();
        return;
      }
      startY = null;
      refreshing = true;
      move(HOLD, true);
      el.dataset.refreshing = "";
      timer = window.setTimeout(() => window.location.reload(), REFRESH_DELAY);
    };

    const handleTouchCancel = () => {
      if (!refreshing) settle();
    };

    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    window.addEventListener("touchcancel", handleTouchCancel, { passive: true });

    return () => {
      window.clearTimeout(timer);
      release();
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
      window.removeEventListener("touchcancel", handleTouchCancel);
    };
  }, [enabled]);

  if (!enabled) return null;

  return (
    <div
      ref={spinner}
      aria-hidden
      className="group pointer-events-none fixed inset-x-0 z-30 flex -translate-y-1/2 justify-center text-muted-foreground opacity-0"
    >
      <svg
        viewBox="0 0 28 28"
        className="h-7 w-7 group-data-refreshing:animate-[spin_800ms_steps(8)_infinite]"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
      >
        {Array.from({ length: SPOKES }, (_, i) => (
          <line
            key={i}
            x1="14"
            y1="2.5"
            x2="14"
            y2="7.5"
            opacity={0.2 + (0.8 * (i + 1)) / SPOKES}
            transform={`rotate(${(i * 360) / SPOKES} 14 14)`}
          />
        ))}
      </svg>
    </div>
  );
};

export default PullToRefresh;

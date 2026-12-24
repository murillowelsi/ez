import { useEffect, useRef, type TouchEvent } from "react";

const HOLD_MS = 420;
const SLOP = 10;

/** A finger held still on an element. The tap that would follow it is swallowed. */
export function useLongPress(onHold: (el: HTMLElement) => void, enabled = true) {
    const timer = useRef(0);
    const start = useRef({ x: 0, y: 0 });
    const held = useRef(false);
    const cancel = () => clearTimeout(timer.current);
    useEffect(() => cancel, []);

    if (!enabled) return {};
    return {
        onTouchStart: (e: TouchEvent<HTMLElement>) => {
            cancel();
            held.current = false;
            if (e.touches.length > 1) return;
            const el = e.currentTarget;
            start.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
            timer.current = window.setTimeout(() => {
                held.current = true;
                navigator.vibrate?.(10);
                onHold(el);
            }, HOLD_MS);
        },
        onTouchMove: (e: TouchEvent<HTMLElement>) => {
            const { clientX, clientY } = e.touches[0];
            if (Math.hypot(clientX - start.current.x, clientY - start.current.y) > SLOP) cancel();
        },
        onTouchEnd: (e: TouchEvent<HTMLElement>) => {
            cancel();
            if (held.current && e.cancelable) e.preventDefault();
        },
        onTouchCancel: cancel,
    };
}

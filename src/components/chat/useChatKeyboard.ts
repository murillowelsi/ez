import { useEffect, type RefObject } from "react";

/**
 * Touch behaviour of the full-screen conversation on phones, as in the iPhone's Messages:
 * - only the messages scroll: a drag elsewhere, or in a short conversation, would push the
 *   whole screen around while the keyboard is open (iOS)
 * - a finger that comes down from the messages onto the field takes the keyboard away
 */
export function useChatKeyboard(active: boolean, screen: RefObject<HTMLElement | null>, list: RefObject<HTMLElement | null>, field: RefObject<HTMLTextAreaElement | null>) {
    useEffect(() => {
        const el = screen.current;
        if (!active || !el) return;
        let inList = false;

        const onStart = (e: TouchEvent) => {
            inList = !!list.current?.contains(e.target as Node);
        };
        const onMove = (e: TouchEvent) => {
            const box = list.current;
            const ta = field.current;
            if (e.touches.length > 1) return;
            if (inList && ta && document.activeElement === ta && e.touches[0].clientY > ta.getBoundingClientRect().top) ta.blur();
            const scrolls = (node: HTMLElement | null) => !!node && node.scrollHeight > node.clientHeight + 1;
            const free = (inList && scrolls(box)) || (ta?.contains(e.target as Node) && scrolls(ta));
            if (!free && e.cancelable) e.preventDefault();
        };

        el.addEventListener("touchstart", onStart, { passive: true });
        el.addEventListener("touchmove", onMove, { passive: false });
        return () => {
            el.removeEventListener("touchstart", onStart);
            el.removeEventListener("touchmove", onMove);
        };
    }, [active, screen, list, field]);
}

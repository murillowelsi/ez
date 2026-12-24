import { useEffect, useRef, useState, type ReactNode } from "react";
import { GlassCard } from "@/components/liquid-glass";
import { cn } from "@/lib/utils";

/** The bubble's glass: a soft light on the rim over its own colour */
const OPTICS = { light: 0.55, shadow: 0 };

/** One to three emojis and nothing else: shown big, without a bubble */
const ONLY_EMOJI = /^(?:\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier}|\u200D\p{Extended_Pictographic})*\s*){1,3}$/u;

interface ChatBubbleProps {
    text: string;
    mine: boolean;
    /** Place in its block: the corner that points to the sender closes on the last one */
    first: boolean;
    last: boolean;
    failed?: boolean;
    pending?: boolean;
    children?: ReactNode;
}

/**
 * A message on the kit's glass card. Each glass has its own canvas, so only the bubbles on
 * screen or close to it are glass; the others keep the same shape and colour in plain CSS.
 */
export function ChatBubble({ text, mine, first, last, failed, pending }: ChatBubbleProps) {
    const ref = useRef<HTMLDivElement>(null);
    const [near, setNear] = useState(false);
    const big = ONLY_EMOJI.test(text.trim());

    useEffect(() => {
        const el = ref.current;
        if (!el || big || typeof IntersectionObserver === "undefined") return;
        const io = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: "50% 0px" });
        io.observe(el);
        return () => io.disconnect();
    }, [big]);

    if (big) return <div className={cn("py-0.5 text-[44px] leading-tight", pending && "opacity-60")}>{text}</div>;

    const look = cn(
        "relative w-fit max-w-full px-4 py-2.5 text-[16px] leading-[1.35] whitespace-pre-wrap wrap-anywhere md:text-[15px]",
        mine ? "bg-primary text-primary-foreground" : "bg-surface-2 text-foreground",
        // Written out whole: the kit reads the corners from the class
        mine
            ? first
                ? last ? "rounded-[22px_22px_6px_22px]" : "rounded-[22px_22px_8px_22px]"
                : last ? "rounded-[22px_8px_6px_22px]" : "rounded-[22px_8px_8px_22px]"
            : first
                ? last ? "rounded-[22px_22px_22px_6px]" : "rounded-[22px_22px_22px_8px]"
                : last ? "rounded-[8px_22px_22px_6px]" : "rounded-[8px_22px_22px_8px]",
        failed && "outline-1 outline-dashed outline-offset-2 outline-destructive-ink",
        (pending || failed) && "opacity-60"
    );

    return (
        <div ref={ref} className="max-w-full">
            {near ? (
                <GlassCard material="tinted" optics={OPTICS} className={look}>{text}</GlassCard>
            ) : (
                <div className={look}>{text}</div>
            )}
        </div>
    );
}

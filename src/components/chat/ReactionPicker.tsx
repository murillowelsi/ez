import { useMemo, useState, type RefObject } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Copy, Plus } from "lucide-react";
import { GlassButton, GlassButtonGroup, GlassButtonGroupItem, GlassCard } from "@/components/liquid-glass";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";

const QUICK = ["👍", "❤️", "😂", "😮", "😢", "🙏"];
const MORE = [
    ...QUICK,
    "🔥", "💪", "👏", "🙌", "🎉", "🏆", "🥇", "🚀",
    "🏃", "🚴", "🏊", "🏋️", "✅", "💯", "⚡", "🎯",
    "😍", "😎", "🤩", "😅", "😴", "🥵", "🥶", "🤕",
    "🤔", "😬", "😡", "👎", "👀",
];

interface ReactionPickerProps {
    /** The message being held */
    anchor: HTMLElement;
    /** The conversation: the bar stays inside it, above the keyboard */
    screen: RefObject<HTMLElement | null>;
    mine: boolean;
    current?: string;
    onPick: (emoji: string) => void;
    onCopy: () => void;
    onClose: () => void;
}

/** WhatsApp's bar of reactions over a message: six at hand, "+" for the others */
export function ReactionPicker({ anchor, screen, mine, current, onPick, onCopy, onClose }: ReactionPickerProps) {
    const { t } = useLanguage();
    const tc = t.chatComponent;
    const [more, setMore] = useState(false);
    const touch = window.matchMedia("(pointer: coarse)").matches;
    // A message taller than the screen still leaves room for the bar over it
    const at = useMemo(() => ({
        current: {
            getBoundingClientRect: () => {
                const r = anchor.getBoundingClientRect();
                const top = Math.max(r.top, (screen.current?.getBoundingClientRect().top ?? 0) + 150);
                return new DOMRect(r.left, top, r.width, Math.max(0, r.bottom - top));
            },
        },
    }), [anchor, screen]);
    const label = (emoji: string) => (emoji === current ? tc.removeReaction : tc.reactWith).replace("{{emoji}}", emoji);

    return (
        <Popover.Root open onOpenChange={(open) => !open && onClose()}>
            <Popover.Anchor virtualRef={at} />
            <Popover.Portal>
                <Popover.Content
                    side="top"
                    align={mine ? "end" : "start"}
                    sideOffset={8}
                    collisionPadding={10}
                    collisionBoundary={screen.current}
                    aria-label={tc.react}
                    // The field keeps its focus, so the keyboard stays as it is
                    onOpenAutoFocus={(e) => touch && e.preventDefault()}
                    onCloseAutoFocus={(e) => e.preventDefault()}
                    onMouseDown={(e) => e.preventDefault()}
                    className={cn(
                        "z-[60] flex touch-none flex-col gap-2 outline-hidden motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2",
                        mine ? "items-end" : "items-start"
                    )}
                >
                    {more ? (
                        <GlassCard tint={1} blur={0} className="glass-grey grid grid-cols-7 gap-0.5 rounded-[26px] p-2">
                            {MORE.map((emoji) => (
                                <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => onPick(emoji)}
                                    aria-label={label(emoji)}
                                    aria-pressed={emoji === current}
                                    className={cn(
                                        "grid h-11 w-11 place-items-center rounded-full text-[26px] leading-none outline-hidden transition-transform hover:scale-115 focus-visible:ring-2 focus-visible:ring-ring active:scale-90",
                                        emoji === current && "bg-primary/45"
                                    )}
                                >
                                    {emoji}
                                </button>
                            ))}
                        </GlassCard>
                    ) : (
                        <GlassButtonGroup material="clear" tint={1} size="lg" aria-label={tc.react} className="glass-grey !h-13">
                            {QUICK.map((emoji) => (
                                <GlassButtonGroupItem
                                    key={emoji}
                                    onClick={() => onPick(emoji)}
                                    aria-label={label(emoji)}
                                    aria-pressed={emoji === current}
                                    className={cn("!h-11 w-11 !px-0 !text-[26px] leading-none", emoji === current && "bg-primary/45")}
                                >
                                    {emoji}
                                </GlassButtonGroupItem>
                            ))}
                            <GlassButtonGroupItem onClick={() => setMore(true)} aria-label={tc.moreEmojis} className="!h-11 w-11 !px-0 [&_svg]:!size-5">
                                <Plus />
                            </GlassButtonGroupItem>
                        </GlassButtonGroup>
                    )}
                    {/* Holding a message opens this instead of selecting its text, so copying lives here */}
                    {touch && !more && (
                        <GlassButton tint={1} size="md" icon={<Copy />} iconPosition="start" onClick={onCopy}>
                            {tc.copy}
                        </GlassButton>
                    )}
                </Popover.Content>
            </Popover.Portal>
        </Popover.Root>
    );
}

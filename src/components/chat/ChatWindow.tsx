import { Button } from "@/components/glass/AppButton";
import { GlassButton, GlassCard } from "@/components/liquid-glass";
import { BackButton } from "@/components/BackButton";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, Check, CheckCheck, MoreVertical, SmilePlus, Trash2 } from "lucide-react";
import { Message } from "@/types/chat";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { ActionMenu, type ActionMenuItem } from "@/components/ui/action-menu";
import { cn } from "@/lib/utils";
import { useLanguage } from "@/contexts/LanguageContext";
import { useIsMobile } from "@/hooks/use-mobile";
import { useVisualViewport } from "@/hooks/useVisualViewport";
import { formatChatDay } from "./chatDates";
import { formatDate } from "@/lib/dates";
import { isNearBottom, unseenItems } from "./chatScroll";
import { groupChatRows, newMessageId, type ChatItem } from "./chatGroups";
import { chatOutbox, useChatOutbox } from "./chatOutbox";
import { ChatBubble } from "./ChatBubble";
import { ReactionPicker } from "./ReactionPicker";
import { useChatKeyboard } from "./useChatKeyboard";
import { useLongPress } from "./useLongPress";
import { toast } from "@/hooks/use-toast";

interface ChatWindowProps {
    /** Keys the per-conversation draft */
    chatId: string;
    messages: Message[];
    currentUserId: string;
    /** Saves the message under `messageId` (the same id on a retry); rejects on failure */
    onSendMessage: (text: string, messageId: string) => Promise<void>;
    /** Sets my reaction to a message; null takes it away */
    onReact: (messageId: string, emoji: string | null) => Promise<void>;
    /** The history is still on its way */
    loading?: boolean;
    participantName: string;
    participantPhotoURL?: string;
    /** Line under the name: "Your coach", "Athlete" */
    subtitle?: string;
    onBack?: () => void;
    onDelete?: () => void;
}

/** What floats over the messages has the glass of the app's bars */
const BAR = { tint: 1, blur: 0 } as const;
const CHIP = { light: 0.55, shadow: 0 };

/** The field grows up to 5 lines, then scrolls inside */
const MAX_FIELD_LINES = 5;

const draftKey = (chatId: string) => `ez-chat-draft-v1:${chatId}`;
const readDraft = (chatId: string) => {
    try {
        return sessionStorage.getItem(draftKey(chatId)) ?? "";
    } catch {
        return "";
    }
};
const saveDraft = (chatId: string, text: string) => {
    try {
        if (text) sessionStorage.setItem(draftKey(chatId), text);
        else sessionStorage.removeItem(draftKey(chatId));
    } catch {
        /* private mode: the draft just isn't kept */
    }
};

function DateSeparator({ date }: { date: Date }) {
    const { t, language } = useLanguage();
    return (
        <div className="mt-4 mb-1 flex justify-center">
            <span className="text-[11px] font-semibold text-muted-foreground">
                {formatChatDay(date, language, { today: t.common.today, yesterday: t.timeline.activity.yesterday })}
            </span>
        </div>
    );
}

/**
 * One conversation: the messages fill the screen, and who it is with and the field float over
 * them in glass. On phones it is a full-screen layer (fixed, as tall as the visible area, so the
 * field sits right above the keyboard); from md up it fills the panel next to the list.
 */
export default function ChatWindow({
    chatId,
    messages,
    currentUserId,
    onSendMessage,
    onReact,
    loading,
    participantName,
    participantPhotoURL,
    subtitle,
    onBack,
    onDelete,
}: ChatWindowProps) {
    const { t, language } = useLanguage();
    const tc = t.chatComponent;
    const isMobile = useIsMobile();
    const { keyboardOpen } = useVisualViewport(isMobile);

    const screenRef = useRef<HTMLDivElement>(null);
    const listRef = useRef<HTMLDivElement>(null);
    const footRef = useRef<HTMLDivElement>(null);
    // Without focus the keyboard is on its way out: the screen is whole again at once, instead of
    // when the browser says so, which is after the keyboard has gone
    const [focused, setFocused] = useState(false);
    const typing = focused && keyboardOpen;
    const fieldRef = useRef<HTMLTextAreaElement>(null);
    const [draft, setDraftState] = useState(() => readDraft(chatId));
    const setDraft = useCallback((text: string) => {
        setDraftState(text);
        saveDraft(chatId, text);
    }, [chatId]);
    const outbox = useChatOutbox(chatId);
    useChatKeyboard(isMobile, screenRef, listRef, fieldRef);

    // Server messages + local ones not saved yet, each with its delivery status
    const items: ChatItem[] = useMemo(() => {
        const local = new Map(outbox.map((o) => [o.id, o]));
        const list: ChatItem[] = messages.map((m) => ({
            id: m.id,
            text: m.text,
            senderId: m.senderId,
            at: m.createdAt?.seconds ? new Date(m.createdAt.seconds * 1000) : null,
            read: m.read,
            status: local.get(m.id)?.status ?? (m.createdAt ? "sent" : "sending"),
            reactions: m.reactions,
        }));
        const onServer = new Set(messages.map((m) => m.id));
        for (const o of outbox) {
            if (!onServer.has(o.id)) list.push({ id: o.id, text: o.text, senderId: currentUserId, at: null, read: false, status: o.status });
        }
        return list;
    }, [messages, outbox, currentUserId]);
    const rows = useMemo(() => groupChatRows(items, currentUserId), [items, currentUserId]);

    // ---- Scroll: follow the end only when the reader is already there ----
    const atBottomRef = useRef(true);
    const seenRef = useRef<Set<string> | null>(null);
    const [unseen, setUnseen] = useState(0);

    const scrollToEnd = useCallback((smooth: boolean) => {
        const el = listRef.current;
        if (!el) return;
        el.scrollTo({ top: el.scrollHeight, behavior: smooth ? "smooth" : "auto" });
        atBottomRef.current = true;
        setUnseen(0);
    }, []);

    const onScroll = () => {
        const el = listRef.current;
        if (!el) return;
        atBottomRef.current = isNearBottom(el);
        if (atBottomRef.current) setUnseen(0);
    };

    useLayoutEffect(() => {
        // Wait for the server history before the first jump to the end
        if (messages.length === 0) return;
        const seen = seenRef.current;
        const firstLoad = seen === null;
        const fresh = firstLoad ? [] : unseenItems(items, seen);
        seenRef.current = new Set(items.map((m) => m.id));
        if (firstLoad) return scrollToEnd(false);
        if (fresh.length === 0) {
            // A reaction makes its message taller
            if (atBottomRef.current) scrollToEnd(false);
            return;
        }
        const mine = fresh.some((m) => m.senderId === currentUserId);
        if (mine || atBottomRef.current) scrollToEnd(true);
        else setUnseen((n) => n + fresh.length);
    }, [items, messages.length, currentUserId, scrollToEnd]);

    // The keyboard makes the list shorter and a growing field covers more of it: the room under
    // the last message follows the field, and a reader at the end stays there
    const [footHeight, setFootHeight] = useState(72);
    useLayoutEffect(() => {
        const el = listRef.current;
        const foot = footRef.current;
        if (!el || !foot || typeof ResizeObserver === "undefined") return;
        const ro = new ResizeObserver(() => {
            setFootHeight(foot.offsetHeight);
            if (atBottomRef.current) el.scrollTop = el.scrollHeight;
        });
        ro.observe(el);
        ro.observe(foot);
        return () => ro.disconnect();
    }, []);
    useLayoutEffect(() => {
        const el = listRef.current;
        if (el && atBottomRef.current) el.scrollTop = el.scrollHeight;
    }, [footHeight]);

    // ---- Field: textarea that grows to 5 lines ----
    useLayoutEffect(() => {
        const ta = fieldRef.current;
        if (!ta) return;
        const style = getComputedStyle(ta);
        const line = parseFloat(style.lineHeight) || 22;
        const pad = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom);
        const border = parseFloat(style.borderTopWidth) + parseFloat(style.borderBottomWidth);
        const max = line * MAX_FIELD_LINES + pad + border;
        ta.style.height = "auto";
        const next = Math.min(ta.scrollHeight + border, max);
        ta.style.height = `${next}px`;
        ta.style.overflowY = ta.scrollHeight + border > max ? "auto" : "hidden";
    }, [draft]);

    const canSend = draft.trim().length > 0;

    // The text moves from the field to a "Sending…" bubble at once; it is never lost:
    // on failure the bubble stays with "Not sent · Try again" (same id, so no duplicates)
    const deliver = useCallback(async (id: string, text: string) => {
        chatOutbox.put(chatId, { id, text, status: "sending" });
        try {
            await onSendMessage(text, id);
            chatOutbox.remove(chatId, id);
        } catch {
            chatOutbox.put(chatId, { id, text, status: "failed" });
        }
    }, [chatId, onSendMessage]);

    const send = () => {
        if (!canSend) return;
        const text = draft.trim();
        setDraft("");
        fieldRef.current?.focus();
        void deliver(newMessageId(), text);
    };

    const retry = (item: ChatItem) => void deliver(item.id, item.text);

    // ---- Reactions ----
    const [picking, setPicking] = useState<{ item: ChatItem; el: HTMLElement } | null>(null);
    const myReaction = picking ? items.find((i) => i.id === picking.item.id)?.reactions?.[currentUserId] : undefined;
    const react = (emoji: string) => {
        if (!picking) return;
        setPicking(null);
        onReact(picking.item.id, emoji === myReaction ? null : emoji).catch(() => toast({ title: tc.reactError, variant: "destructive" }));
    };
    const copy = async () => {
        if (!picking) return;
        setPicking(null);
        try {
            await navigator.clipboard.writeText(picking.item.text);
            toast({ title: tc.copied });
        } catch {
            toast({ title: tc.copyError, variant: "destructive" });
        }
    };

    const onKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
        // Phones: Enter is a new line, sending is the button. Desktop: Enter sends, Shift+Enter breaks.
        if (e.key !== "Enter" || e.shiftKey || isMobile || e.nativeEvent.isComposing) return;
        e.preventDefault();
        send();
    };

    const menuItems: ActionMenuItem[] = onDelete
        ? [{ icon: Trash2, label: tc.deleteConversation, onClick: onDelete, destructive: true }]
        : [];

    // "Read" shows once, under my latest message
    const lastMineId = [...items].reverse().find((m) => m.senderId === currentUserId && m.status === "sent")?.id;

    const placeholder = tc.messageTo.replace("{{name}}", participantName);

    return (
        <>
            {/* Behind the screen while its height follows the keyboard: the page never shows through */}
            <div aria-hidden className="fixed inset-0 z-50 bg-background md:hidden" />
            <div
                ref={screenRef}
                data-no-pull=""
                style={isMobile && !focused ? ({ "--app-vh": "100dvh", "--app-vv-top": "0px" } as React.CSSProperties) : undefined}
                className={cn(
                    "overflow-hidden",
                    "max-md:fixed max-md:inset-x-0 max-md:top-0 max-md:z-50 max-md:h-(--app-vh,100dvh) max-md:translate-y-(--app-vv-top,0px) max-md:bg-background",
                    "motion-safe:max-md:transition-[height] motion-safe:max-md:duration-200 motion-safe:max-md:ease-out",
                    "md:relative md:min-h-0 md:flex-1"
                )}
            >
                {/* Messages: the only part that scrolls. They fade out under the header and the field. */}
                <div
                    ref={listRef}
                    onScroll={onScroll}
                    onWheel={() => picking && setPicking(null)}
                    onTouchStart={() => picking && setPicking(null)}
                    onClick={(e) => {
                        // A tap on the messages puts the keyboard away
                        if (isMobile && !(e.target as Element).closest("button, a")) fieldRef.current?.blur();
                    }}
                    // The glass over the messages doesn't picture them: it covers them, and they scroll
                    data-glass-skip=""
                    data-testid="chat-messages"
                    style={{
                        paddingBottom: footHeight + 8,
                        "--head": isMobile ? "calc(env(safe-area-inset-top) + 64px)" : "72px",
                        maskImage: `linear-gradient(to bottom, transparent 0, transparent calc(var(--head) - 28px), #000 calc(var(--head) + 16px), #000 calc(100% - ${footHeight + 4}px), transparent calc(100% - ${Math.round(footHeight / 3)}px))`,
                    } as React.CSSProperties}
                    className="absolute inset-0 overflow-y-auto overscroll-contain px-3 pt-[calc(var(--head)+12px)] md:px-5"
                >
                    <div className="flex min-h-full flex-col justify-end">
                        {items.length === 0 && !loading && (
                            <div className="my-auto flex flex-col items-center gap-3 px-6 text-center">
                                <CachedAvatar
                                    src={participantPhotoURL}
                                    alt={participantName}
                                    fallback={participantName[0]?.toUpperCase()}
                                    className="h-20 w-20"
                                    fallbackClassName="bg-primary text-2xl font-semibold text-primary-foreground"
                                />
                                <p className="text-sm text-muted-foreground">{tc.noMessages}</p>
                            </div>
                        )}

                        {rows.map((row) =>
                            row.kind === "day" ? (
                                <DateSeparator key={row.key} date={row.date} />
                            ) : (
                                <MessageBlock key={row.key} mine={row.mine} items={row.items} lastMineId={lastMineId} onRetry={retry} me={currentUserId} pickingId={picking?.item.id} onPick={(item, el) => setPicking({ item, el })} />
                            )
                        )}
                    </div>
                </div>

                {/* Back, who, more: one glass each */}
                <div className="pointer-events-none absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-3 pt-[calc(env(safe-area-inset-top)+8px)] *:pointer-events-auto md:px-4 md:pt-3">
                    {onBack && <BackButton className="shrink-0 md:hidden" onClick={onBack} label={t.athlete.chat.back} />}

                    <GlassCard {...BAR} className="glass-grey flex h-12 min-w-0 items-center gap-2.5 rounded-full py-1 pr-5 pl-1.5">
                        <CachedAvatar
                            src={participantPhotoURL}
                            alt=""
                            fallback={participantName[0]?.toUpperCase()}
                            className="h-9 w-9 shrink-0"
                            fallbackClassName="bg-primary text-sm font-semibold text-primary-foreground"
                        />
                        <div className="min-w-0">
                            <p className="truncate text-[15px] leading-tight font-semibold">{participantName}</p>
                            {subtitle && <p className="truncate text-[12px] leading-tight opacity-65">{subtitle}</p>}
                        </div>
                    </GlassCard>

                    {menuItems.length > 0 ? (
                        <ActionMenu title={participantName} items={menuItems}>
                            <Button type="button" variant="outline" size="icon" className="!h-11 w-11 shrink-0 [&_svg]:!size-5" aria-label={tc.moreActions}>
                                <MoreVertical />
                            </Button>
                        </ActionMenu>
                    ) : (
                        <span aria-hidden className="w-11 shrink-0" />
                    )}
                </div>

                {/* Field */}
                <div
                    ref={footRef}
                    className={cn(
                        "pointer-events-none absolute inset-x-0 bottom-0 px-3 pt-2 *:pointer-events-auto md:px-4 md:pb-4",
                        // Home-indicator gap only while the keyboard is closed
                        typing ? "pb-2" : "pb-[max(0.75rem,env(safe-area-inset-bottom))]"
                    )}
                >
                    {/* "N new ↓" while reading older messages */}
                    {unseen > 0 && (
                        <GlassButton
                            tint={1}
                            size="sm"
                            onClick={() => scrollToEnd(true)}
                            aria-label={tc.jumpToLatest}
                            icon={<ArrowDown />}
                            className="!absolute -top-10 left-1/2 !h-9 -translate-x-1/2"
                        >
                            {unseen === 1 ? tc.newOne : tc.newOther.replace("{{n}}", String(unseen))}
                        </GlassButton>
                    )}
                    <form
                        onSubmit={(e) => {
                            e.preventDefault();
                            send();
                        }}
                    >
                        <GlassCard {...BAR} className="glass-grey flex items-end gap-1 rounded-[26px] p-1.5">
                            <textarea
                                ref={fieldRef}
                                name="message"
                                rows={1}
                                value={draft}
                                onChange={(e) => setDraft(e.target.value)}
                                onKeyDown={onKeyDown}
                                onFocus={() => setFocused(true)}
                                onBlur={() => setFocused(false)}
                                placeholder={placeholder}
                                aria-label={placeholder}
                                enterKeyHint={isMobile ? "enter" : "send"}
                                autoComplete="off"
                                className="min-h-10 min-w-0 flex-1 resize-none overscroll-contain border-0 bg-transparent py-[9px] pr-2 pl-3.5 text-[16px] leading-[22px] text-inherit outline-hidden placeholder:truncate placeholder:text-current placeholder:opacity-55"
                            />
                            <GlassButton
                                type="submit"
                                material="tinted"
                                pull={false}
                                disabled={!canSend}
                                // Keep focus (and the keyboard) on the field when tapping send
                                onMouseDown={(e) => e.preventDefault()}
                                onPointerDown={(e) => e.preventDefault()}
                                aria-label={t.athlete.chat.send}
                                icon={<ArrowUp strokeWidth={2.6} />}
                                className="w-10 !px-0 [&_svg]:!size-5 bg-primary text-primary-foreground"
                            />
                        </GlassCard>
                    </form>
                </div>
            </div>
            {picking && (
                <ReactionPicker
                    anchor={picking.el}
                    screen={screenRef}
                    mine={picking.item.senderId === currentUserId}
                    current={myReaction}
                    onPick={react}
                    onCopy={() => void copy()}
                    onClose={() => setPicking(null)}
                />
            )}
        </>
    );
}

interface MessageBlockProps {
    mine: boolean;
    items: ChatItem[];
    lastMineId?: string;
    onRetry: (item: ChatItem) => void;
    me: string;
    /** The message whose reactions are open: the others step back */
    pickingId?: string;
    onPick: (item: ChatItem, el: HTMLElement) => void;
}

/** A bubble with its reactions: hold it (phones) or use the button beside it (mouse, keyboard) */
function Reactable({ item, mine, me, picking, onPick, children }: { item: ChatItem; mine: boolean; me: string; picking: boolean; onPick: MessageBlockProps["onPick"]; children: React.ReactNode }) {
    const { t } = useLanguage();
    const tc = t.chatComponent;
    const ref = useRef<HTMLDivElement>(null);
    const can = item.status === "sent";
    const open = () => ref.current && onPick(item, ref.current);
    const hold = useLongPress(open, can);
    const emojis = Object.values(item.reactions ?? {});
    const kinds = [...new Set(emojis)];

    return (
        <div className={cn("group flex max-w-full items-center gap-1", mine && "flex-row-reverse")}>
            <div className={cn("flex min-w-0 flex-col transition-transform duration-200", mine ? "items-end" : "items-start", picking && "motion-safe:scale-[1.03]")}>
                <div ref={ref} {...hold} className="max-w-full pointer-coarse:select-none [-webkit-touch-callout:none]">
                    {children}
                </div>
                {kinds.length > 0 && (
                    <button
                        type="button"
                        onClick={open}
                        aria-label={`${tc.reactions}: ${emojis.join(" ")}`}
                        className={cn("relative z-10 -mt-2 mb-0.5 rounded-full outline-hidden ring-2 ring-background focus-visible:ring-ring motion-safe:animate-in motion-safe:zoom-in-50", mine ? "mr-2.5" : "ml-2.5")}
                    >
                        <GlassCard
                            material="tinted"
                            optics={CHIP}
                            className={cn("flex h-6 items-center gap-1 rounded-full bg-surface-2 px-2 text-[14px] leading-none text-foreground", item.reactions?.[me] && "font-semibold")}
                        >
                            {kinds.join("")}
                            {emojis.length > kinds.length && <span className="text-[11px]">{emojis.length}</span>}
                        </GlassCard>
                    </button>
                )}
            </div>
            {can && (
                <button
                    type="button"
                    onClick={open}
                    aria-label={tc.react}
                    title={tc.react}
                    className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-muted-foreground opacity-0 outline-hidden transition-opacity group-hover:opacity-100 hover:bg-accent hover:text-foreground focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-ring pointer-coarse:sr-only"
                >
                    <SmilePlus className="h-[18px] w-[18px]" aria-hidden />
                </button>
            )}
        </div>
    );
}

/** Consecutive messages from one person: one time, the "tail" only on the last bubble */
function MessageBlock({ mine, items, lastMineId, onRetry, me, pickingId, onPick }: MessageBlockProps) {
    const { t, language } = useLanguage();
    const tc = t.chatComponent;
    const last = items[items.length - 1];
    const sent = items.filter((i) => i.status === "sent");
    const lastSent = sent[sent.length - 1];
    const showRead = mine && lastSent && lastSent.id === lastMineId;

    return (
        <div className={cn("mt-2.5 flex items-end gap-2", mine && "justify-end")}>
            <div className={cn("flex max-w-[80%] min-w-0 flex-col gap-[3px] md:max-w-[min(70%,34rem)]", mine ? "items-end" : "items-start")}>
                {items.map((item, i) => {
                    const first = i === 0;
                    const isLast = i === items.length - 1;
                    return (
                        <div key={item.id} className={cn("flex max-w-full flex-col gap-1 transition-opacity duration-200", mine ? "items-end" : "items-start", pickingId && pickingId !== item.id && "opacity-35")}>
                            <Reactable item={item} mine={mine} me={me} picking={pickingId === item.id} onPick={onPick}>
                                <ChatBubble
                                    text={item.text}
                                    mine={mine}
                                    first={first}
                                    last={isLast}
                                    failed={item.status === "failed"}
                                    pending={item.status === "sending"}
                                />
                            </Reactable>
                            {item.status === "sending" && item !== last && (
                                <span className="px-1.5 text-[11px] text-muted-foreground">{tc.sending}</span>
                            )}
                            {item.status === "failed" && (
                                <span role="alert" className="flex items-center gap-1 px-1.5 text-xs text-destructive-ink">
                                    {tc.notSent} ·
                                    <button type="button" onClick={() => onRetry(item)} className="min-h-6 font-semibold text-foreground underline-offset-2 hover:underline">
                                        {tc.retry}
                                    </button>
                                </span>
                            )}
                        </div>
                    );
                })}
                {last.status !== "failed" && (
                    <span className="flex items-center gap-1 px-1.5 text-[11px] text-muted-foreground">
                        {last.status === "sending" || !last.at ? tc.sending : formatDate(last.at, "time", language)}
                        {showRead && (lastSent.read ? (
                            <>
                                {" · "}
                                <CheckCheck className="h-3.5 w-3.5 text-primary-ink" aria-hidden />
                                {tc.read}
                            </>
                        ) : (
                            <Check className="h-3.5 w-3.5" aria-label={tc.sent} />
                        ))}
                    </span>
                )}
            </div>
        </div>
    );
}

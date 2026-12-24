import type { ReactNode } from "react";
import { MessageSquarePlus } from "lucide-react";
import { Button } from "@/components/glass/AppButton";
import { GlassRow } from "@/components/glass/GlassRow";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { ListSkeleton } from "@/components/feedback/skeletons";
import { useLanguage } from "@/contexts/LanguageContext";
import { cn } from "@/lib/utils";
import type { Chat } from "@/types/chat";
import { formatChatTime } from "./chatDates";

interface ChatListProps {
    chats: Chat[];
    loading?: boolean;
    selectedChatId?: string | null;
    currentUserId: string;
    nameOf: (chat: Chat) => string;
    photoOf: (chat: Chat) => string | undefined;
    onSelect: (chat: Chat) => void;
    onNew: () => void;
    /** Above the conversations: the invitation to turn on notices */
    invite?: ReactNode;
    className?: string;
}

/** The conversations, the same for coach and athlete. Phones: the whole page; from md up: the left column. */
export default function ChatList({ chats, loading, selectedChatId, currentUserId, nameOf, photoOf, onSelect, onNew, invite, className }: ChatListProps) {
    const { t, language } = useLanguage();
    const tc = t.chatComponent;

    return (
        <div className={cn("flex min-h-0 w-full flex-col md:w-88 md:border-r md:border-border/50", className)}>
            {/* Phones have the title in the top bar and the button at the bottom */}
            <div className="hidden shrink-0 items-center justify-between py-4 pr-4 pl-5 md:flex">
                <h2 className="text-title-sm">{tc.conversations}</h2>
                <Button type="button" variant="outline" size="icon" onClick={onNew} aria-label={t.athlete.chat.newMessage} title={t.athlete.chat.newMessage}>
                    <MessageSquarePlus />
                </Button>
            </div>

            <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-3 pt-3 pb-24 md:pt-0 md:pb-3">
                {invite}
                {loading ? (
                    <ListSkeleton />
                ) : chats.length === 0 ? (
                    <div className="flex flex-col items-center gap-4 px-6 py-14 text-center">
                        <p className="text-sm text-muted-foreground">{t.athlete.chat.noConversations}</p>
                        <Button type="button" onClick={onNew}>{t.athlete.chat.startChat}</Button>
                    </div>
                ) : (
                    chats.map((chat) => {
                        const name = nameOf(chat);
                        const unread = chat.unreadCount?.[currentUserId] || 0;
                        return (
                            <GlassRow key={chat.id} selected={chat.id === selectedChatId} onClick={() => onSelect(chat)} className="shrink-0 md:rounded-2xl md:p-3">
                                <CachedAvatar
                                    src={photoOf(chat)}
                                    alt={name}
                                    fallback={name[0]?.toUpperCase()}
                                    className="h-12 w-12 shrink-0"
                                    fallbackClassName="bg-primary text-base font-semibold text-primary-foreground"
                                />
                                <span className="flex min-w-0 flex-1 flex-col gap-0.5">
                                    <span className="flex items-baseline justify-between gap-2">
                                        <span className="truncate text-[16px] font-semibold md:text-[15px]">{name}</span>
                                        {chat.lastMessageTime && (
                                            <span className={cn("shrink-0 text-xs", unread > 0 ? "font-semibold text-primary-ink" : "font-normal text-muted-foreground")}>
                                                {formatChatTime(new Date(chat.lastMessageTime.seconds * 1000), language, t.timeline.activity.yesterday)}
                                            </span>
                                        )}
                                    </span>
                                    <span className="flex items-center justify-between gap-2">
                                        <span className={cn("truncate text-sm", unread > 0 ? "font-medium" : "font-normal text-muted-foreground")}>
                                            {chat.lastMessage || tc.noMessagesYet}
                                        </span>
                                        {unread > 0 && (
                                            <span className="flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1 text-[11px] font-bold text-primary-foreground">
                                                {unread > 9 ? "9+" : unread}
                                            </span>
                                        )}
                                    </span>
                                </span>
                            </GlassRow>
                        );
                    })
                )}
            </div>
        </div>
    );
}

/** From md up, the right side while no conversation is open */
export function ChatNoneOpen({ title, description }: { title: string; description: string }) {
    return (
        <div className="flex h-full flex-col items-center justify-center gap-1 p-8 text-center">
            <p className="text-title-sm">{title}</p>
            <p className="text-sm text-muted-foreground">{description}</p>
        </div>
    );
}

import { GlassRow } from "@/components/glass/GlassRow";
import { useEffect, useRef, useState, useMemo } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { GlassFab } from "@/components/glass/GlassFab";
import ChatWindow from "@/components/chat/ChatWindow";
import { ChatService } from "@/services/chat";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Chat, Message } from "@/types/chat";
import { MessageSquarePlus, Search } from "lucide-react";
import ChatList, { ChatNoneOpen } from "@/components/chat/ChatList";
import AthletePortalLayout from "@/components/athlete/AthletePortalLayout";
import { toast } from "@/hooks/use-toast";
import { getPublicProfilesByRole } from "@/services/usersService";
import type { PublicProfile } from "@/types/user";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { Input } from "@/components/ui/input";
import { CachedAvatar } from "@/components/ui/cached-avatar";

import { cn } from "@/lib/utils";

// Set when a conversation is opened from the list, so "back" can pop that entry
type ChatLocationState = { fromList?: boolean } | null;

export default function AthleteChat() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const navigate = useNavigate();
    const location = useLocation();
    const [searchParams, setSearchParams] = useSearchParams();
    // The open conversation lives in the URL (?c=<chatId>) so system back closes it and links can deep-link
    const selectedChatId = searchParams.get("c");
    const [chats, setChats] = useState<Chat[]>([]);
    // A chat just created from "New Message" may not be in the subscription yet
    const [createdChat, setCreatedChat] = useState<Chat | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);
    // Coach names settled (loaded or failed): until then the list would show "Coach" placeholders
    const [adminsReady, setAdminsReady] = useState(false);

    // Admin selection state
    const [admins, setAdmins] = useState<PublicProfile[]>([]);
    const [isNewChatOpen, setIsNewChatOpen] = useState(false);
    const [searchQuery, setSearchQuery] = useState("");
    const [loadingAdmins, setLoadingAdmins] = useState(false);

    // Admin lookup map
    const adminMap = useMemo(() => {
        const map: Record<string, { name: string; photoURL?: string }> = {};
        admins.forEach(a => { map[a.id] = { name: a.displayName, photoURL: a.photoURL }; });
        return map;
    }, [admins]);

    // Load admins
    useEffect(() => {
        const loadAdmins = async () => {
            try {
                // Admins and editors are the possible chat recipients (public profiles only)
                setAdmins(await getPublicProfilesByRole(["admin"]));
            } catch (error) {
                console.error("Error loading admins:", error);
            } finally {
                setAdminsReady(true);
            }
        };
        loadAdmins();
    }, []);

    // Subscribe to athlete's chats
    useEffect(() => {
        if (!user) return;

        const unsubscribe = ChatService.subscribeToAthleteChats(user.uid, (updatedChats) => {
            // Filter out legacy chats or chats with placeholder IDs
            const validChats = updatedChats.filter(c =>
                !c.participantIds.includes("ADMIN_ID_PLACEHOLDER")
            );

            setChats(validChats);
            setLoading(false);
        });

        return () => unsubscribe();
    }, [user]);

    const selectedChat = useMemo(
        () => selectedChatId
            ? chats.find((c) => c.id === selectedChatId)
                ?? (createdChat?.id === selectedChatId ? createdChat : null)
            : null,
        [selectedChatId, chats, createdChat]
    );

    const openChat = (chatId: string) => {
        // Desktop switches chats in place; only the first open pushes a history entry
        setSearchParams({ c: chatId }, {
            replace: !!selectedChatId,
            state: selectedChatId ? location.state : { fromList: true },
        });
    };

    // One conversation: it opens at once, a list of one is only an extra tap
    const autoOpened = useRef(false);
    const onlyChatId = chats.length === 1 ? chats[0].id : null;
    useEffect(() => {
        if (loading || autoOpened.current || selectedChatId || !onlyChatId) return;
        autoOpened.current = true;
        setSearchParams({ c: onlyChatId }, { replace: true });
    }, [loading, onlyChatId, selectedChatId, setSearchParams]);

    const closeChat = () => {
        if ((location.state as ChatLocationState)?.fromList) navigate(-1);
        // The list only helps when there is another conversation, or another coach to write to
        else if (chats.length > 1 || admins.length > 1) setSearchParams({}, { replace: true });
        else if (location.key !== "default" && window.history.state?.idx > 0) navigate(-1);
        else navigate("/athlete", { replace: true });
    };

    // Subscribe to messages when a chat is selected
    useEffect(() => {
        if (!selectedChat || !user) return;

        setMessages([]);
        ChatService.markAsRead(selectedChat.id, user.uid);
        // New-message alerts come from the real push (/api/notify), not from here
        const unsubscribe = ChatService.subscribeToMessages(selectedChat.id, (msgs) => {
            setMessages(msgs);
            if (msgs.length > 0) {
                ChatService.markAsRead(selectedChat.id, user.uid).catch(console.error);
            }
        });

        return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedChat?.id, user]);

    const handleStartChat = async (admin: PublicProfile) => {
        if (!user) return;
        try {
            const chatObj = await ChatService.createOrGetChat(
                user.uid,
                user.displayName || "Athlete",
                admin.id
            );
            setCreatedChat(chatObj);
            setIsNewChatOpen(false);
            openChat(chatObj.id);
        } catch (error) {
            console.error("Error starting chat:", error);
            toast({ title: t.athlete.chat.startChatError, variant: "destructive" });
        }
    };

    const handleSendMessage = async (text: string, messageId: string) => {
        if (!selectedChat || !user) {
            toast({ title: t.athlete.chat.noActiveChat, variant: "destructive" });
            throw new Error("no active chat");
        }
        // A failure is shown on the message bubble, with "Try again"
        await ChatService.sendMessage(selectedChat.id, user.uid, text, user.displayName || user.email || "Athlete", undefined, undefined, messageId);
    };

    const getChatDisplayName = (chat: Chat) => {
        const otherId = chat.participantIds.find(id => id !== user?.uid);
        if (otherId && adminMap[otherId]) {
            return adminMap[otherId].name;
        }
        return t.athlete.chat.coachFallback;
    };

    const getChatPhotoURL = (chat: Chat): string | undefined => {
        const otherId = chat.participantIds.find(id => id !== user?.uid);
        if (otherId && adminMap[otherId]) {
            return adminMap[otherId].photoURL;
        }
        return undefined;
    };

    const filteredAdmins = admins.filter(a =>
        a.displayName.toLowerCase().includes(searchQuery.toLowerCase())
    );

    return (
        <AthletePortalLayout title={t.athlete.chat.title} showHeader={true} fullHeight={true} hideBottomNav={!!selectedChat} immersive={!!selectedChat}>
            <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden md:rounded-[28px] md:border md:bg-card">

                <ChatList
                    chats={chats}
                    loading={loading || !adminsReady}
                    selectedChatId={selectedChat?.id}
                    currentUserId={user?.uid || ""}
                    nameOf={getChatDisplayName}
                    photoOf={getChatPhotoURL}
                    onSelect={(chat) => openChat(chat.id)}
                    onNew={() => setIsNewChatOpen(true)}
                    className={cn(selectedChat && "max-md:hidden")}
                />

                {/* Chat Window */}
                <div className={cn(
                    "flex-1 flex flex-col min-h-0",
                    !selectedChat ? "hidden md:flex" : "flex"
                )}>
                    {selectedChat ? (
                        <ChatWindow
                            key={selectedChat.id}
                            chatId={selectedChat.id}
                            messages={messages}
                            currentUserId={user?.uid || ""}
                            onSendMessage={handleSendMessage}
                            onReact={(messageId, emoji) => ChatService.react(selectedChat.id, messageId, user?.uid || "", emoji)}
                            loading={messages.length === 0 && !!selectedChat.lastMessage}
                            participantName={getChatDisplayName(selectedChat)}
                            participantPhotoURL={getChatPhotoURL(selectedChat)}
                            subtitle={t.chatComponent.yourCoach}
                            onBack={closeChat}
                        />
                    ) : (
                        <ChatNoneOpen title={t.athlete.chat.selectConversation} description={t.athlete.chat.selectConversationDescription} />
                    )}
                </div>
            </div>
        <ResponsiveModal open={isNewChatOpen} onOpenChange={setIsNewChatOpen} title={t.athlete.chat.newMessage}>
            <div className="space-y-4">
                {/* Search only pays off with many coaches; no autofocus, so the iOS keyboard doesn't pop up and push the sheet off screen */}
                {admins.length > 6 && (
                    <div className="relative">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            placeholder={t.athlete.chat.searchCoaches}
                            className="pl-9"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                    </div>
                )}
                <div className="max-h-[min(60dvh,420px)] overflow-y-auto space-y-1">
                    {filteredAdmins.length === 0 ? (
                        <p className="text-center text-muted-foreground p-4">{t.athlete.chat.noCoachesFound}</p>
                    ) : (
                        filteredAdmins.map((admin) => (
                            <GlassRow
                                key={admin.id}
                                onClick={() => handleStartChat(admin)}
                            >
                                <CachedAvatar
                                    className="h-11 w-11"
                                    src={admin.photoURL}
                                    alt={admin.displayName}
                                    fallback={admin.displayName[0]?.toUpperCase()}
                                />
                                <div>
                                    <p className="font-medium">{admin.displayName}</p>
                                    <p className="text-xs text-muted-foreground">{t.athlete.chat.coachFallback}</p>
                                </div>
                            </GlassRow>
                        ))
                    )}
                </div>
            </div>
        </ResponsiveModal>
        {/* Mobile FAB — only shown on chat list view */}
        {!selectedChat && (
            <GlassFab label={t.athlete.chat.newMessage} icon={MessageSquarePlus} onClick={() => setIsNewChatOpen(true)} />
        )}
        </AthletePortalLayout>
    );
}

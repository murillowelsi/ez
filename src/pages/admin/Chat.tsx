import { useEffect, useState } from "react";
import { GlassFab } from "@/components/glass/GlassFab";
import { useLocation, useNavigate } from "react-router-dom";
import AdminLayout from "@/components/AdminLayout";
import ChatWindow from "@/components/chat/ChatWindow";
import { ChatService } from "@/services/chat";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { Chat, Message } from "@/types/chat";
import { MessageSquarePlus, Search } from "lucide-react";
import ChatList, { ChatNoneOpen } from "@/components/chat/ChatList";
import { GlassRow } from "@/components/glass/GlassRow";
import { Input } from "@/components/ui/input";
import { getAllUsers } from "@/services/usersService";
import { User } from "@/types/user";
import { CachedAvatar } from "@/components/ui/cached-avatar";
import { ResponsiveModal } from "@/components/ui/responsive-modal";
import { ResponsiveConfirm } from "@/components/ui/responsive-confirm";
import { cn } from "@/lib/utils";
import { toast } from "@/hooks/use-toast";
import { ListSkeleton } from "@/components/feedback/skeletons";
import { PushInvite } from "@/components/push/PushInvite";

export default function AdminChat() {
    const { user } = useAuth();
    const { t } = useLanguage();
    const location = useLocation();
    const navigate = useNavigate();

    const [chats, setChats] = useState<Chat[]>([]);
    const [selectedChat, setSelectedChat] = useState<Chat | null>(null);
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);

    // New Chat Dialog
    const [isNewChatOpen, setIsNewChatOpen] = useState(false);
    const [athletes, setAthletes] = useState<User[]>([]);
    const [searchQuery, setSearchQuery] = useState("");
    const [loadingAthletes, setLoadingAthletes] = useState(false);

    // Whether current chat was opened via deep link
    const [openedViaDeepLink, setOpenedViaDeepLink] = useState(false);

    // Delete Chat
    const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
    const [deleting, setDeleting] = useState(false);

    // All users for name resolution
    const [allUsers, setAllUsers] = useState<User[]>([]);

    useEffect(() => {
        getAllUsers({ includeDisabled: true }).then(setAllUsers).catch(console.error);
    }, []);

    useEffect(() => {
        if (!user) return;
        const unsubscribe = ChatService.subscribeToUserChats(user.uid, (updatedChats) => {
            setChats(updatedChats);
            setLoading(false);
            if (selectedChat) {
                const updated = updatedChats.find(c => c.id === selectedChat.id);
                if (updated) setSelectedChat(updated);
            }
        });
        return () => unsubscribe();
    }, [user, selectedChat?.id]);

    // Open specific chat when navigated here with state
    useEffect(() => {
        const state = location.state as { openChatId?: string } | null;
        if (!state?.openChatId || chats.length === 0) return;
        const target = chats.find(c => c.id === state.openChatId);
        if (target) {
            setSelectedChat(target);
            setOpenedViaDeepLink(true);
            // Clear state so refresh doesn't re-select
            window.history.replaceState({}, "");
        }
    }, [location.state, chats]);

    useEffect(() => {
        if (!selectedChat || !user) return;
        ChatService.markAsRead(selectedChat.id, user.uid);
        // New-message alerts come from the real push (/api/notify), not from here
        const unsubscribe = ChatService.subscribeToMessages(selectedChat.id, (msgs) => {
            setMessages(msgs);
            if (msgs.length > 0) ChatService.markAsRead(selectedChat.id, user.uid).catch(console.error);
        });
        return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [selectedChat?.id, user]);

    useEffect(() => {
        if (!isNewChatOpen) return;
        setSearchQuery("");
        setLoadingAthletes(true);
        getAllUsers().then((users) => {
            setAthletes(users.filter((u) => u.role === "athlete"));
            setLoadingAthletes(false);
        });
    }, [isNewChatOpen]);

    const getChatDisplayName = (chat: Chat) => {
        const otherId = chat.participantIds.find(id => id !== user?.uid);
        if (otherId) {
            const otherUser = allUsers.find(u => u.id === otherId);
            if (otherUser) return otherUser.displayName;
        }
        return chat.athleteName || t.admin.chat.athleteFallback;
    };

    const getChatPhotoURL = (chat: Chat): string | undefined => {
        const otherId = chat.participantIds.find(id => id !== user?.uid);
        if (otherId) {
            return allUsers.find(u => u.id === otherId)?.photoURL;
        }
        return undefined;
    };

    const handleSendMessage = async (text: string, messageId: string) => {
        if (!selectedChat || !user) throw new Error("no active chat");
        await ChatService.sendMessage(selectedChat.id, user.uid, text, user.displayName || user.email || "Coach", undefined, undefined, messageId);
    };

    const handleStartChat = async (athlete: User) => {
        if (!user) return;
        try {
            const chat = await ChatService.createOrGetChat(athlete.id, athlete.displayName, user.uid);
            setSelectedChat(chat);
            setIsNewChatOpen(false);
        } catch (error) {
            console.error("Failed to start chat", error);
        }
    };

    const handleDeleteChat = async () => {
        if (!selectedChat) return;
        setDeleting(true);
        try {
            await ChatService.deleteChat(selectedChat.id);
            setSelectedChat(null);
            setMessages([]);
            setIsDeleteDialogOpen(false);
            toast({ title: t.admin.chat.toast.deleteSuccess });
        } catch (error) {
            console.error("Failed to delete chat", error);
            toast({ title: t.admin.chat.toast.deleteError, variant: "destructive" });
        } finally {
            setDeleting(false);
        }
    };

    const filteredAthletes = athletes.filter(
        (a) =>
            a.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            a.email.toLowerCase().includes(searchQuery.toLowerCase())
    );

    const newChatModalContent = (
        <div className="space-y-4">
            <div className="relative">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder={t.admin.chat.searchAthletes}
                    className="pl-9"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                />
            </div>
            <div className="max-h-[min(55dvh,420px)] overflow-y-auto space-y-2">
                {loadingAthletes ? (
                    <ListSkeleton rows={4} />
                ) : filteredAthletes.length === 0 ? (
                    <p className="text-center text-muted-foreground p-4">{t.admin.chat.noAthletesFound}</p>
                ) : (
                    filteredAthletes.map((athlete) => (
                        <GlassRow key={athlete.id} onClick={() => handleStartChat(athlete)}>
                            <CachedAvatar
                                src={athlete.photoURL}
                                alt={athlete.displayName}
                                fallback={athlete.displayName[0]?.toUpperCase()}
                                className="h-11 w-11 shrink-0"
                            />
                            <span className="min-w-0">
                                <span className="block truncate font-medium">{athlete.displayName}</span>
                                <span className="block truncate text-xs text-muted-foreground">{athlete.email}</span>
                            </span>
                        </GlassRow>
                    ))
                )}
            </div>
        </div>
    );

    return (
        <AdminLayout fullHeight hideBottomNav={!!selectedChat} immersive={!!selectedChat}>
            <div className="flex flex-col md:flex-row flex-1 min-h-0 overflow-hidden">

                <ChatList
                    chats={chats}
                    loading={loading}
                    selectedChatId={selectedChat?.id}
                    currentUserId={user?.uid || ""}
                    nameOf={getChatDisplayName}
                    photoOf={getChatPhotoURL}
                    onSelect={setSelectedChat}
                    onNew={() => setIsNewChatOpen(true)}
                    invite={<PushInvite place="chat-coach" title={t.push.invite.chatCoachTitle} description={t.push.invite.chatCoachDescription} />}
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
                            subtitle={t.chatComponent.athleteRole}
                            onBack={() => {
                            if (openedViaDeepLink) {
                                navigate(-1);
                            } else {
                                setSelectedChat(null);
                            }
                            setOpenedViaDeepLink(false);
                        }}
                            onDelete={() => setIsDeleteDialogOpen(true)}
                        />
                    ) : (
                        <ChatNoneOpen title={t.admin.chat.selectConversation} description={t.admin.chat.selectConversationDescription} />
                    )}
                </div>
            </div>

            {/* Mobile FAB */}
            {!selectedChat && (
                <GlassFab label={t.admin.chat.newMessage} icon={MessageSquarePlus} onClick={() => setIsNewChatOpen(true)} />
            )}

            {/* New Chat Modal */}
            <ResponsiveModal
                open={isNewChatOpen}
                onOpenChange={setIsNewChatOpen}
                title={t.admin.chat.newMessage}
            >
                {newChatModalContent}
            </ResponsiveModal>

            {/* Delete Confirmation */}
            <ResponsiveConfirm
                open={isDeleteDialogOpen}
                onOpenChange={setIsDeleteDialogOpen}
                title={t.chatComponent.deleteConversation}
                description={t.chatComponent.deleteConversationDescription.replace("{{name}}", selectedChat ? getChatDisplayName(selectedChat) : "")}
                confirmLabel={t.chatComponent.deleteConfirm}
                destructive
                loading={deleting}
                onConfirm={handleDeleteChat}
            />
        </AdminLayout>
    );
}

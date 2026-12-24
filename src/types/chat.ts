import { Timestamp } from "firebase/firestore";

export interface Message {
  id: string;
  text: string;
  senderId: string;
  senderName?: string;
  createdAt: Timestamp;
  read: boolean;
  /** One emoji per person, by uid */
  reactions?: Record<string, string>;
}

export interface Chat {
  id: string;
  participantIds: string[];
  athleteName?: string;
  athleteId?: string;
  lastMessage?: string;
  lastMessageTime?: Timestamp;
  unreadCount?: Record<string, number>;
}

export type NavSection = 'chats' | 'search' | 'media' | 'starred' | 'memories' | 'stats';
export type ThemeMode = 'light' | 'dark' | 'system';

export interface Contact {
  name: string;
  phones: string[];
}

export interface ApiChatContact {
  id: number;
  name: string;
}

export interface ApiChat {
  _id: number;
  user: string | null;
  subject: string | null;
  sort_timestamp: number;
  created_timestamp: number;
  first_timestamp?: number | null;
  archived?: number;
  message_count?: number;
  last_message_text?: string | null;
  last_message_type?: number | null;
  last_message_from_me?: number | null;
  contact?: ApiChatContact;
}

export interface ChatItem {
  id: number;
  isChat: boolean;
  name: string;
  initials: string;
  color: string;
  lastMessageTime: string;
  lastMessagePreview: string;
  sortTimestamp: number;
  firstTimestamp: number | null;
  messageCount: number;
  archived: boolean;
}

export interface QuotedMessage {
  from_me: number;
  timestamp: number;
  message_type: number;
  text_data: string | null;
  key_id: string;
  file_path: string | null;
  width: number | null;
  height: number | null;
  thumbnail: string | null;
  user: string | null;
  name?: string | null;
  color?: string;
}

export interface ApiMessage {
  _id: number;
  chat_row_id: number;
  from_me: number;
  key_id: string;
  sender_jid_row_id: number | null;
  status: number;
  broadcast: number;
  recipient_count: number;
  participant_hash: string | null;
  origination_flags: number;
  origin: number;
  timestamp: number;
  received_timestamp: number;
  receipt_server_timestamp: number;
  message_type: number;
  text_data: string | null;
  starred: number;
  lookup_tables: number;
  sort_id: number;
  message_add_on_flags: number;
  file_path: string | null;
  width: number | null;
  height: number | null;
  media_name?: string | null;
  mime_type?: string | null;
  file_size?: number | null;
  media_caption?: string | null;
  media_wa_type?: number | null;
  thumbnail: string | null;
  action_type: number | null;
  user: string | null;
  quoted?: QuotedMessage;
}

export interface MessageData extends ApiMessage {
  date: string;
  time: string;
  name: string | null;
  color: string;
  isStatus: boolean;
  isSent: boolean;
  hasQuote: boolean;
  isFirstOnDay: boolean;
  isFirstFromUser: boolean;
}

export interface TimelineMonth {
  month: string; // YYYY-MM
  count: number;
  first_timestamp: number;
  last_timestamp: number;
}

export interface ChatTimeline {
  months: TimelineMonth[];
  days: string[]; // YYYY-MM-DD
  totalMessages: number;
  firstTimestamp: number | null;
  lastTimestamp: number | null;
}

export interface SearchResultItem {
  _id: number;
  chat_row_id: number;
  chat_name: string;
  is_chat?: boolean;
  from_me: number;
  sender_name: string;
  key_id?: string;
  timestamp: number;
  message_type: number;
  text_data: string | null;
  starred?: number;
  file_path: string | null;
  media_name?: string | null;
}

export interface MediaItem {
  _id: number;
  chat_row_id: number;
  chat_name: string;
  from_me: number;
  sender_name: string;
  timestamp: number;
  message_type: number;
  text_data: string | null;
  starred: number;
  file_path: string | null;
  width: number | null;
  height: number | null;
  media_name: string | null;
  mime_type: string | null;
  file_size: number | null;
}

export interface JumpTarget {
  chatId: number;
  messageId?: number;
  keyId?: string;
  timestamp?: number;
  first?: boolean;
  highlightQuery?: string;
  nonce: number;
}

export interface LightboxState {
  items: MediaItem[];
  index: number;
}

export interface StatsResponse {
  overview: {
    total_messages: number;
    sent_messages: number;
    starred_messages: number;
    first_timestamp: number | null;
    last_timestamp: number | null;
  };
  byType: { message_type: number; count: number }[];
  byYear: { year: string; count: number }[];
  topChats: { chat_row_id: number; name: string; count: number }[];
  topSenders: { name: string; count: number }[];
}

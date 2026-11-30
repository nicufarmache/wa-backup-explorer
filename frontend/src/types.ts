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
  contact?: ApiChatContact;
}

export interface ChatItem {
  id: number;
  isChat: boolean;
  name: string;
  lastMessage: string;
  disabled: boolean;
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
  thumbnail: string | null;
  action_type: number | null;
  user: string | null;
  quoted?: QuotedMessage;
  media_caption?: string | null;
  media_wa_type?: number | null;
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

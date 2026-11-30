export type NavSection =
  | 'chats'
  | 'calls'
  | 'statuses'
  | 'search'
  | 'media'
  | 'starred'
  | 'memories'
  | 'stats';
export type ThemeMode = 'light' | 'dark' | 'system';
export type ChatKind = 'direct' | 'group' | 'community' | 'channel' | 'broadcast' | 'bot';

export interface Contact {
  name: string;
  phones: string[];
}

export interface ApiChatContact {
  id: number;
  name: string;
}

export interface ChatLabel {
  id: number;
  name: string;
  color_id?: number;
}

export interface ApiChat {
  _id: number;
  jid_row_id?: number;
  user: string | null;
  server?: string | null;
  subject: string | null;
  display_name?: string | null;
  sort_timestamp: number;
  created_timestamp: number;
  first_timestamp?: number | null;
  archived?: number;
  hidden?: number;
  group_type?: number;
  ephemeral_expiration?: number;
  group_member_count?: number;
  chat_kind?: ChatKind;
  labels?: ChatLabel[];
  message_count?: number;
  last_message_text?: string | null;
  last_message_type?: number | null;
  last_message_from_me?: number | null;
  contact?: ApiChatContact;
}

export interface ChatItem {
  id: number;
  isChat: boolean;
  chatKind: ChatKind;
  name: string;
  initials: string;
  color: string;
  lastMessageTime: string;
  lastMessagePreview: string;
  sortTimestamp: number;
  firstTimestamp: number | null;
  messageCount: number;
  archived: boolean;
  hidden: boolean;
  ephemeralExpiration: number;
  groupMemberCount: number;
  labels: ChatLabel[];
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
  media_name?: string | null;
  user: string | null;
  display_name?: string | null;
  place_name?: string | null;
  vcard_name?: string | null;
  link_title?: string | null;
  mentions?: MessageMention[];
  name?: string | null;
  color?: string;
}

export interface MessageReaction {
  emoji: string;
  from_me: boolean;
  sender_name: string;
  timestamp: number;
}

export interface MessagePollOption {
  id: number;
  name: string;
  vote_total: number;
  voters: string[];
}

export interface MessagePoll {
  selectable_options_count: number;
  options: MessagePollOption[];
}

export interface MessageEventResponse {
  response: number;
  extra_guest_count: number;
  from_me: boolean;
  sender_name: string;
}

export interface MessageEvent {
  is_canceled: boolean;
  name: string;
  description: string | null;
  location_latitude: number | null;
  location_longitude: number | null;
  location_name: string | null;
  location_address: string | null;
  join_link: string | null;
  start_time: number | null;
  end_time: number | null;
  responses: MessageEventResponse[];
}

export interface MessageLocation {
  latitude: number | null;
  longitude: number | null;
  place_name: string | null;
  place_address: string | null;
  url: string | null;
  live_location_share_duration: number | null;
  live_location_final_latitude: number | null;
  live_location_final_longitude: number | null;
}

export interface MessageVcard {
  fn: string;
  phones: string[];
  org: string | null;
  raw: string;
}

export interface MessageCall {
  video_call: boolean;
  duration: number;
  call_result: number | null;
  from_me: boolean;
  is_group_call: boolean;
}

export interface AlbumItem {
  _id: number;
  message_type: number;
  file_path: string | null;
  width: number | null;
  height: number | null;
  text_data: string | null;
  media_caption: string | null;
  mime_type: string | null;
}

export interface MessageAlbum {
  image_count: number;
  video_count: number;
  items: AlbumItem[];
}

export interface MessageLinkPreview {
  url: string | null;
  title: string | null;
  description: string | null;
  preview_type?: number | null;
}

export interface MessageMention {
  raw_user: string | null;
  user: string | null;
  display_name: string | null;
}

export interface MessageTemplate {
  content: string | null;
  footer: string | null;
  buttons: { text: string; extra?: string | null }[];
}

export interface MessageSystemInfo {
  is_me_joined?: boolean;
  old_data?: string | null;
  participants?: string[];
  old_number?: string | null;
  new_number?: string | null;
  device_added_count?: number;
  device_removed_count?: number;
  old_username?: string | null;
  new_username?: string | null;
  display_name?: string | null;
  business_name?: string | null;
  privacy_message_type?: number | null;
  is_blocked?: boolean;
  event_name?: string | null;
  is_video_call?: boolean;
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
  media_duration?: number | null;
  page_count?: number | null;
  is_animated_sticker?: number | null;
  raw_transcription_text?: string | null;
  first_viewed_timestamp?: number | null;
  media_wa_type?: number | null;
  thumbnail: string | null;
  action_type: number | null;
  user: string | null;
  display_name?: string | null;
  quoted?: QuotedMessage;
  reactions?: MessageReaction[];
  edited?: { edited_timestamp: number };
  pinned?: { state: number; timestamp: number };
  poll?: MessagePoll;
  event?: MessageEvent;
  location?: MessageLocation;
  vcards?: MessageVcard[];
  call?: MessageCall;
  album?: MessageAlbum;
  album_parent_id?: number;
  view_once?: { state: number };
  link_preview?: MessageLinkPreview;
  mentions?: MessageMention[];
  forwarded?: { score: number };
  ephemeral?: { duration: number; expire_timestamp: number; keep_in_chat: boolean };
  revoked?: { admin_name: string | null; revoke_timestamp: number | null };
  audio_waveform?: number[];
  transcription_status?: number | null;
  template?: MessageTemplate;
  bot_info?: { model_type: number | null; disclaimer: string | null };
  newsletter_info?: { view_count: number | null; forwards_count: number | null; comments_count: number | null };
  system_info?: MessageSystemInfo;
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

export interface CallLogItem {
  _id: number;
  chat_id: number | null;
  name: string;
  is_group: boolean;
  from_me: boolean;
  timestamp: number;
  video_call: boolean;
  duration: number;
  call_result: number;
  participants: { name: string; call_result: number }[];
}

export interface StatusItem {
  _id: number;
  chat_row_id: number;
  from_me: boolean;
  sender_name: string;
  timestamp: number;
  message_type: number;
  text_data: string | null;
  file_path: string | null;
  mime_type: string | null;
  width: number | null;
  height: number | null;
  background_color: number | null;
  has_embedded_music: boolean;
  is_group_status: boolean;
}

export interface ChatInfoResponse {
  chat: {
    _id: number;
    subject: string | null;
    created_timestamp: number;
    ephemeral_expiration: number;
    group_type: number;
    group_member_count: number;
    server: string | null;
    raw_string: string | null;
  };
  participants: {
    jid_row_id: number;
    user: string | null;
    name: string;
    role: 'creator' | 'admin' | 'member';
    add_timestamp: number | null;
    label: string | null;
  }[];
  pastParticipants: {
    user: string | null;
    name: string;
    timestamp: number | null;
    reason: number | null;
  }[];
  pinnedMessages: {
    _id: number;
    timestamp: number;
    message_type: number;
    text_data: string | null;
    sender_name: string;
    pinned_timestamp: number | null;
  }[];
}

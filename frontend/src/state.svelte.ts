import type {
  ChatItem,
  ChatLabel,
  Contact,
  JumpTarget,
  LightboxState,
  MediaItem,
  NavSection,
  ThemeMode,
} from './types';

const THEME_KEY = 'wa-explorer-theme';

const getInitialTheme = (): ThemeMode => {
  if (typeof window === 'undefined') return 'system';
  const stored = window.localStorage.getItem(THEME_KEY);
  if (stored === 'light' || stored === 'dark' || stored === 'system') return stored;
  return 'system';
};

export const appState = $state<{
  contacts: Contact[] | null;
  chats: ChatItem[];
  labels: ChatLabel[];
  selectedChatId: number | null;
  activeNav: NavSection;
  theme: ThemeMode;
  jumpTarget: JumpTarget | null;
  lightbox: LightboxState | null;
  highlightQuery: string;
}>({
  contacts: null,
  chats: [],
  labels: [],
  selectedChatId: null,
  activeNav: 'chats',
  theme: getInitialTheme(),
  jumpTarget: null,
  lightbox: null,
  highlightQuery: '',
});

export const applyTheme = (mode: ThemeMode) => {
  appState.theme = mode;
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(THEME_KEY, mode);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const shouldDark = mode === 'dark' || (mode === 'system' && prefersDark);
  document.documentElement.classList.toggle('dark', shouldDark);
};

export const cycleTheme = () => {
  const next: ThemeMode =
    appState.theme === 'light' ? 'dark' : appState.theme === 'dark' ? 'system' : 'light';
  applyTheme(next);
};

export const jumpToMessage = (opts: Omit<JumpTarget, 'nonce'>) => {
  appState.selectedChatId = opts.chatId;
  appState.activeNav = 'chats';
  appState.highlightQuery = opts.highlightQuery ?? '';
  appState.jumpTarget = {
    ...opts,
    nonce: Date.now() + Math.random(),
  };
  if (opts.messageId) {
    window.history.replaceState(null, '', `#/chat/${opts.chatId}/msg/${opts.messageId}`);
  } else {
    window.history.replaceState(null, '', `#/chat/${opts.chatId}`);
  }
};

export const selectChat = (chatId: number) => {
  appState.selectedChatId = chatId;
  appState.activeNav = 'chats';
  appState.jumpTarget = null;
  appState.highlightQuery = '';
  window.history.replaceState(null, '', `#/chat/${chatId}`);
};

export const openLightbox = (items: MediaItem[], index: number) => {
  appState.lightbox = { items, index };
};

export const closeLightbox = () => {
  appState.lightbox = null;
};
